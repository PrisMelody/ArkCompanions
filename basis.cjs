// Produce compatible variants of one topology at each stage of hand support.
// Matrix differences keep gaze attachments, clothing draw order and deforms
// identical across each set. The hand becomes fixed at full support.
module.exports=function basis(rig){
 const poses=(name,i)=>rig.pose(name,i/36+.000005).mat
 const zero=poses('start',0),hold=poses('brace_hold',0)
 const free=[poses('start',29),poses('brake',6)],fixed=[poses('sway',3),poses('sway',15)]
 return function sample(i,variant){
  const u=Math.max(0,Math.min(1,(32-i)/29)),w=u*u*(3-2*u)
  return rig.pose('recover',i/36+.000005,{adjust(mat,names){
   for(let b=0;b<mat.length;b++){
    const name=names[b]
    if(variant==='up'){
     if(!/^(root|hips|seatTail|tail|tailTip|shoe|thigh|calf|boot|pendulum|hem|skirt|flap_|coat)/.test(name)){
      const anchor=/^(supportHand|supportForeB|bracePalm)/.test(name)?1:/^(supportForeA|supportUpperB)/.test(name)?.48:0
      mat[b][3]+=24*(1-anchor*w)
     }
    }else if(variant==='lag'){
     if(/^(swing|tip|tailTip|seatTail|pendulum|shoe|hem|flap_hem|flap_seatTail)/.test(name))mat[b][2]+=24
    }else if(variant!==null){
     const d=variant
     for(let k=0;k<4;k++){
      const f=(free[d][b][k]-zero[b][k])*(d?1.08:1.55)
      const a=fixed[d][b][k]-hold[b][k]
      mat[b][k]+=f*(1-w)+a*w
     }
    }
   }
  }}).out
 }
}
