import { useState } from 'preact/hooks'
import { authReady, backend, user } from './lib/backend'

export function AdminSetup() {
  const [msg,setMsg]=useState('')
  const [busy,setBusy]=useState(false)
  const [done,setDone]=useState(false)
  const owner=user.value?.id==='ef208ed4-e419-4f96-8e0c-4c57fed3180a'
  return <main class="screen center" style={{padding:'24px',overflow:'auto'}}>
    <section style={{maxWidth:'380px'}}>
      <h1>BooGoo · Пароль</h1>
      {!authReady.value ? '…' : !user.value ?
        <button class="primary" onClick={()=>backend.signInWithGoogle().catch(()=>setMsg('Не удалось войти.'))}>Войти через Google</button>
        : !owner ? <p>Войдите с учётной записью владельца.</p> : done ?
        <a href="/admin" target="_self" onClick={e=>{e.preventDefault();location.assign('/admin')}}>Перейти к панели →</a> :
        <form onSubmit={async e=>{
          e.preventDefault()
          const form=e.currentTarget
          const data=new FormData(form)
          const password=String(data.get('password'))
          if(password!==data.get('repeat'))return setMsg('Пароли не совпадают.')
          if(new TextEncoder().encode(password).length>72)return setMsg('Максимум 72 байта.')
          setBusy(true)
          try{
            if(!backend.setPassword)throw Error()
            await backend.setPassword(password)
            form.reset();setDone(true);setMsg('Пароль BooGoo сохранён.')
          }catch{setMsg('Пароль не сохранён. Повторите вход через Google и проверьте требования к паролю.')}
          finally{setBusy(false)}
        }}>
          <p>Создайте отдельный пароль BooGoo. Вход через Google сохранится.</p>
          {['password','repeat'].map((name,i)=><label style={{display:'block',margin:'16px 0'}}>{i?'Повторите пароль':'Новый пароль · от 14 символов'}
          <input style={{display:'block',width:'100%',padding:'12px',color:'#13213a',background:'white'}} required type="password" name={name} autoComplete="new-password" minLength={14} maxLength={72}/></label>)}
          <button class="primary" disabled={busy}>Сохранить пароль</button>
        </form>}
      <p role="status">{msg}</p>
    </section>
  </main>
}
