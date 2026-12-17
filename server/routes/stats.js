import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { admin } from '../middleware/auth.js'
const router = Router(), db = new PrismaClient()

// 正社員化した日(fullTimeFrom)より前の日はアルバイト時給で計算
function effOn(staff, date) {
  if (staff.type==='full-time' && staff.fullTimeFrom && date < staff.fullTimeFrom)
    return { ...staff, type:'part-time', wage:staff.prevHourlyWage||0 }
  return staff
}

function calcPay(staff, inT, outT) {
  const pt = t => { const [h,m]=t.split(':').map(Number); return h+m/60 }
  const s=pt(inT); let e=pt(outT); if(e<s) e+=24
  const raw=e-s
  const breakH = raw>8?1:raw>6?0.75:0
  const total=raw-breakH, ot=Math.max(0,total-8), ln=Math.max(0,Math.min(e,29)-Math.max(s,22))
  const bh=staff.type==='full-time'?staff.wage/(staff.standardMonthlyHours||160):staff.wage
  const base=staff.type==='part-time'?(total-ot)*bh:0
  const otP=staff.type==='part-time'?ot*bh*1.25:0
  return { total, ot, ln, breakH, pay:base+otP+ln*bh*0.25 }
}

router.get('/', admin, async (req, res) => {
  try {
    const { from, to } = req.query
    if (!from||!to) return res.status(400).json({ error:'from and to required' })
    const allStaff = await db.staff.findMany({ where:{ storeId:req.staff.storeId }, select:{ id:true, name:true, type:true, wage:true, fixedOvertimeHours:true, standardMonthlyHours:true, fullTimeFrom:true, prevHourlyWage:true }, orderBy:{ sortOrder:'asc' } })
    const punches = await db.punch.findMany({ where:{ staffId:{ in:allStaff.map(s=>s.id) }, date:{ gte:from, lte:to } }, orderBy:[{ staffId:'asc' },{ date:'asc' },{ createdAt:'asc' }] })

    const staffStats = allStaff.map(staff => {
      const sp=punches.filter(p=>p.staffId===staff.id)
      const byDate={}
      sp.forEach(p=>{ if(!byDate[p.date]) byDate[p.date]=[]; byDate[p.date].push(p) })
      let totalHours=0,totalLN=0,totalOT=0,totalPay=0,totalBreak=0
      const days=[]
      Object.entries(byDate).forEach(([date,logs])=>{
        const ins=logs.filter(l=>l.type==='in'),outs=logs.filter(l=>l.type==='out')
        let dh=0,dl=0,do_=0,dp=0,db=0
        const es=effOn(staff,date)
        for(let i=0;i<Math.min(ins.length,outs.length);i++){
          const c=calcPay(es,ins[i].time,outs[i].time)
          dh+=c.total;dl+=c.ln;do_+=c.ot;db+=c.breakH
          if(es.type==='part-time') dp+=c.pay
        }
        totalHours+=dh;totalLN+=dl;totalOT+=do_;totalPay+=dp;totalBreak+=db
        days.push({date,hours:dh,lnHours:dl,otHours:do_,pay:dp,breakHours:db})
      })
      // 期間内の時給分(正社員化前の日を含む) + 期間末日時点で正社員なら月給
      const pe=effOn(staff,to)
      const totalWage=totalPay+(pe.type==='full-time'?staff.wage:0)
      return { staff:{ id:staff.id, name:staff.name, type:pe.type, wage:pe.wage }, totalHours, totalLNHours:totalLN, totalOTHours:totalOT, totalBreakHours:totalBreak, totalWage, days }
    })

    res.json({ from, to, totalWage:staffStats.reduce((a,s)=>a+s.totalWage,0), totalHours:staffStats.reduce((a,s)=>a+s.totalHours,0), staff:staffStats })
  } catch(e) { console.error(e); res.status(500).json({ error:'Server error' }) }
})
export default router
