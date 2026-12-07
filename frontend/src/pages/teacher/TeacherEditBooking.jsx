import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import TeacherLayout from "../../layouts/TeacherLayout";
import useAuth from "../../hooks/useAuth";
import Icon from "../../components/Icon";
import { getBookingDetails, updateTeacherBooking } from "../../services/booking.service";
import { getResources } from "../../services/resource.service";

function dhakaParts(value) {
  const date = new Date(value);
  const dateParts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const dateMap = Object.fromEntries(dateParts.map((part) => [part.type, part.value]));
  const timeParts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
  const timeMap = Object.fromEntries(timeParts.map((part) => [part.type, part.value]));
  return { date: `${dateMap.year}-${dateMap.month}-${dateMap.day}`, time: `${timeMap.hour}:${timeMap.minute}` };
}
function campusIso(date, time) { return `${date}T${time}:00+06:00`; }

export default function TeacherEditBooking() {
  const { id } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [booking,setBooking]=useState(null);
  const [resources,setResources]=useState([]);
  const [selected,setSelected]=useState([]);
  const [purpose,setPurpose]=useState("");
  const [date,setDate]=useState("");
  const [startTime,setStartTime]=useState("");
  const [endTime,setEndTime]=useState("");
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");

  useEffect(()=>{
    const controller=new AbortController();setLoading(true);setError("");
    Promise.all([getBookingDetails(token,id,controller.signal),getResources(token,null,controller.signal)])
      .then(([current,available])=>{
        if(controller.signal.aborted)return;
        setBooking(current);setResources(available);
        setSelected((current.items||[]).map((item)=>String(item.resource_id)));
        setPurpose(current.purpose||"");
        const start=dhakaParts(current.starts_at);const end=dhakaParts(current.ends_at);
        setDate(start.date);setStartTime(start.time);setEndTime(end.time);
      })
      .catch((err)=>{if(!controller.signal.aborted)setError(err.message);})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[token,id]);

  function toggleResource(resourceId){setSelected((current)=>current.includes(String(resourceId))?current.filter((value)=>value!==String(resourceId)):[...current,String(resourceId)]);}
  async function submit(event){
    event.preventDefault();setError("");setNotice("");
    if(!selected.length){setError("Select at least one lab or equipment item.");return;}
    if(!purpose.trim()){setError("Booking purpose is required.");return;}
    if(!date||!startTime||!endTime||new Date(campusIso(date,endTime))<=new Date(campusIso(date,startTime))){setError("Choose a valid date and time range.");return;}
    if(new Date(campusIso(date,startTime))<=new Date()){setError("Booking start time must be in the future.");return;}
    setSaving(true);
    try{
      const result=await updateTeacherBooking(token,id,{resource_ids:selected,purpose:purpose.trim(),starts_at:campusIso(date,startTime),ends_at:campusIso(date,endTime)});
      setBooking(result.booking);setNotice(result.message||"Booking updated successfully.");
      window.scrollTo({top:0,behavior:"smooth"});
    }catch(err){setError(err.message);}finally{setSaving(false);}
  }

  const canEdit=booking&&["pending","approved"].includes(booking.status)&&new Date(booking.starts_at).getTime()>Date.now();
  return <TeacherLayout pageTitle="Edit booking"><div className="mx-auto max-w-3xl space-y-5">
    <Link to="/teacher/bookings" className="inline-flex items-center gap-2 text-sm font-semibold text-[#0b766e]"><Icon name="arrow-left" size={16}/>Back to my bookings</Link>
    <div><h2 className="text-2xl font-bold">Edit reservation</h2><p className="mt-2 text-sm text-[#647876]">Update the resources, time slot or purpose before the reservation starts.</p></div>
    {error&&<p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    {notice&&<div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#e2f2eb] p-4 text-sm text-[#21694f]"><span>{notice}</span><button type="button" onClick={()=>navigate("/teacher/bookings")} className="font-semibold underline">Return to bookings</button></div>}
    {loading?<div className="rounded-xl border border-[#dce5e2] bg-white p-8 text-sm text-[#647876]">Loading booking...</div>:!booking?<div className="rounded-xl border border-[#dce5e2] bg-white p-8 text-sm text-[#647876]">Booking not found.</div>:!canEdit?<div className="rounded-xl border border-[#dce5e2] bg-white p-6 text-sm text-[#647876]">This booking can no longer be edited because it has started or its status does not allow changes.</div>:<form onSubmit={submit} className="space-y-6 rounded-xl border border-[#dce5e2] bg-white p-6">
      <div><p className="text-xs text-[#647876]">Booking reference</p><p className="mt-1 font-semibold">#{booking.id} · <span className="capitalize">{booking.status.replaceAll("_"," ")}</span></p></div>
      <fieldset><legend className="text-sm font-semibold">Select labs and equipment</legend><p className="mb-3 mt-1 text-xs text-[#647876]">Select one or more resources for this reservation.</p><div className="grid gap-2 sm:grid-cols-2">{resources.map((resource)=><label key={resource.id} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${selected.includes(String(resource.id))?"border-[#0b766e] bg-[#f0f8f4]":"border-[#dce5e2]"}`}><input type="checkbox" checked={selected.includes(String(resource.id))} onChange={()=>toggleResource(resource.id)} className="mt-1 accent-[#0b766e]"/><span><span className="block text-sm font-semibold">{resource.name}</span><span className="mt-1 block text-xs capitalize text-[#647876]">{resource.resource_type} · {resource.location||"Location not set"}</span></span></label>)}</div></fieldset>
      <div className="grid gap-4 sm:grid-cols-3"><label className="text-sm font-semibold">Date<input type="date" required min={new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Dhaka"})} value={date} onChange={(e)=>setDate(e.target.value)} className="mt-2 h-11 w-full rounded-lg border border-[#dce5e2] px-3 text-sm font-normal"/></label><label className="text-sm font-semibold">Start time<input type="time" required value={startTime} onChange={(e)=>setStartTime(e.target.value)} className="mt-2 h-11 w-full rounded-lg border border-[#dce5e2] px-3 text-sm font-normal"/></label><label className="text-sm font-semibold">End time<input type="time" required value={endTime} onChange={(e)=>setEndTime(e.target.value)} className="mt-2 h-11 w-full rounded-lg border border-[#dce5e2] px-3 text-sm font-normal"/></label></div>
      <label className="block text-sm font-semibold">Booking purpose<textarea required maxLength={500} rows={4} value={purpose} onChange={(e)=>setPurpose(e.target.value)} className="mt-2 w-full rounded-lg border border-[#dce5e2] p-3 text-sm font-normal"/></label>
      <div className="flex flex-wrap justify-end gap-3 border-t border-[#edf1ef] pt-5"><button type="button" onClick={()=>navigate("/teacher/bookings")} className="rounded-lg border border-[#dce5e2] px-5 py-3 text-sm font-semibold text-[#526e70]">Cancel</button><button type="submit" disabled={saving} className="rounded-lg bg-[#0b766e] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{saving?"Saving changes...":"Save changes"}</button></div>
    </form>}
  </div></TeacherLayout>;
}
