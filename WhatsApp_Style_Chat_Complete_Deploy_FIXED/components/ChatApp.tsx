"use client";
import {useEffect,useMemo,useState} from "react";
import {Check,CheckCheck,LogIn,LogOut,Menu,MoreVertical,Paperclip,Phone,Plus,Search,Send,Settings,Smile,UserRound,Video,X} from "lucide-react";
import {createClient} from "@/lib/supabase";

type Profile={id:string;display_name:string;avatar_url?:string|null;last_seen?:string|null};
type Chat={id:string;title:string|null;is_group:boolean;updated_at:string};
type Message={id:string;conversation_id:string;sender_id:string;body:string;created_at:string;edited_at?:string|null;deleted_at?:string|null};

export default function ChatApp(){
 const supabase=useMemo(()=>createClient(),[]);
 const [user,setUser]=useState<any>(null),[profile,setProfile]=useState<Profile|null>(null);
 const [chats,setChats]=useState<Chat[]>([]),[selected,setSelected]=useState<Chat|null>(null),[messages,setMessages]=useState<Message[]>([]);
 const [text,setText]=useState(""),[search,setSearch]=useState(""),[authOpen,setAuthOpen]=useState(false),[mobile,setMobile]=useState(false),[loading,setLoading]=useState(true);
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[authMode,setAuthMode]=useState<"login"|"signup">("login");

 useEffect(()=>{boot()},[]);
 async function boot(){
  const {data}=await supabase.auth.getUser(); setUser(data.user||null);
  if(data.user){await loadProfile(data.user.id);await loadChats(data.user.id)} else setAuthOpen(true);
  setLoading(false);
  supabase.auth.onAuthStateChange(async(_e,s)=>{setUser(s?.user||null);if(s?.user){await loadProfile(s.user.id);await loadChats(s.user.id)}});
 }
 async function loadProfile(id:string){const {data}=await supabase.from("profiles").select("*").eq("id",id).maybeSingle();if(data)setProfile(data)}
 async function loadChats(id:string){
  const {data}=await supabase.from("conversations").select("id,title,is_group,updated_at,conversation_members!inner(user_id)").eq("conversation_members.user_id",id).order("updated_at",{ascending:false});
  setChats(data||[]);if(!selected&&data?.length)setSelected(data[0]);
 }
 useEffect(()=>{if(!selected||!user)return;loadMessages(selected.id);const ch=supabase.channel("chat-"+selected.id).on("postgres_changes",{event:"INSERT",schema:"public",table:"messages",filter:"conversation_id=eq."+selected.id},p=>setMessages(v=>[...v,p.new as Message])).subscribe();return()=>{supabase.removeChannel(ch)}},[selected?.id,user?.id]);
 async function loadMessages(id:string){const {data}=await supabase.from("messages").select("*").eq("conversation_id",id).is("deleted_at",null).order("created_at",{ascending:true});setMessages(data||[])}
 async function send(){const body=text.trim();if(!body||!selected||!user)return;const {error}=await supabase.from("messages").insert({conversation_id:selected.id,sender_id:user.id,body});if(error)alert(error.message);else setText("")}
 async function auth(){
  if(authMode==="login"){const {error}=await supabase.auth.signInWithPassword({email,password});if(error)alert(error.message);else setAuthOpen(false)}
  else {const {error}=await supabase.auth.signUp({email,password});if(error)alert(error.message);else alert("Account created. Check your email if confirmation is enabled.");}
 }
 async function logout(){await supabase.auth.signOut();setUser(null);setChats([]);setSelected(null);setMessages([]);setAuthOpen(true)}
 async function newChat(){if(!user)return;const title=prompt("Chat name");if(!title)return;const {data,error}=await supabase.from("conversations").insert({title,is_group:false}).select().single();if(error){alert(error.message);return}await supabase.from("conversation_members").insert({conversation_id:data.id,user_id:user.id});await loadChats(user.id);setSelected(data)}
 const filtered=chats.filter(c=>(c.title||"Chat").toLowerCase().includes(search.toLowerCase()));
 if(loading)return <div className="loading">Loading ChatWave…</div>;
 return <main className="app">
  <aside className={"sidebar "+(mobile?"hide-mobile":"")}>
   <header className="sideHead"><div className="brand"><div className="logo">C</div><div><b>ChatWave</b><small>Private messaging</small></div></div><div className="headBtns"><button onClick={newChat}><Plus/></button><button><MoreVertical/></button></div></header>
   <div className="me">{profile?.avatar_url?<img src={profile.avatar_url}/>:<UserRound/>}<div><b>{profile?.display_name||user?.email||"User"}</b><small>{user?.email}</small></div><button onClick={logout} title="Logout"><LogOut/></button></div>
   <div className="search"><Search/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search chats"/></div>
   <div className="filters"><span className="active">All</span><span>Unread</span><span>Groups</span></div>
   <div className="list">{filtered.map(c=><button className={"chatItem "+(selected?.id===c.id?"sel":"")} key={c.id} onClick={()=>{setSelected(c);setMobile(true)}}><div className="avatar"><UserRound/></div><div className="chatMeta"><div><b>{c.title||"Chat"}</b><small>{new Date(c.updated_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</small></div><span>Open conversation</span></div></button>)}{!filtered.length&&<div className="empty">No chats yet.<br/>Press + to create one.</div>}</div>
   <footer className="sideFoot"><button><Settings size={17}/> Settings</button></footer>
  </aside>
  <section className={"conversation "+(!mobile?"hide-mobile":"")}>
   {selected?<><header className="chatHead"><button className="mobileBack" onClick={()=>setMobile(false)}><Menu/></button><div className="avatar"><UserRound/></div><div className="person"><b>{selected.title||"Chat"}</b><small>Private conversation</small></div><div className="actions"><button><Video/></button><button><Phone/></button><button><Search/></button><button><MoreVertical/></button></div></header>
   <div className="messages"><div className="date">TODAY</div>{messages.map(m=>{let own=m.sender_id===user?.id;return <div className={"row "+(own?"own":"")} key={m.id}><div className="bubble"><span>{m.body}</span><small>{new Date(m.created_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})} {own?<CheckCheck size={13}/>:<Check size={12}/>}</small></div></div>})}{!messages.length&&<div className="welcome">No messages yet.<br/><b>Say hello 👋</b></div>}</div>
   <div className="composer"><button><Smile/></button><button><Paperclip/></button><input value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="Type a message"/><button className="send" onClick={send}><Send/></button></div></>:<div className="start"><div className="startLogo">C</div><h2>Welcome to ChatWave</h2><p>Select a conversation or create a new chat.</p></div>}
  </section>
  {authOpen&&<div className="modal"><div className="auth"><button className="close" onClick={()=>user&&setAuthOpen(false)}><X/></button><div className="authLogo">C</div><h2>{authMode==="login"?"Welcome back":"Create account"}</h2><p>{authMode==="login"?"Sign in to continue chatting.":"Create your secure ChatWave account."}</p><input type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)}/><input type="password" placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)}/><button className="primary" onClick={auth}>{authMode==="login"?<><LogIn/> Sign in</>:<>Create account</>}</button><button className="switch" onClick={()=>setAuthMode(authMode==="login"?"signup":"login")}>{authMode==="login"?"Need an account? Sign up":"Already have an account? Sign in"}</button></div></div>}
 </main>
}