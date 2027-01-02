// Tela de entrada: abertura, criar conta, entrar e recuperar senha
import { useEffect, useState } from 'react'
import { ChevronLeft, Eye, EyeOff } from 'lucide-react'
import { emailDe, falha, INSTALADO, LOJAS, ok, sb, SITE, SO_DONO } from './lib'
import { Acao, Botao, Campo, Card, cx, Form, PAG, Privacidade } from './ui'
import { Instalar } from './comum'
import { entraSenha, senhaNova } from './senha'
import { saiuParado } from './seguranca'
import { entraGoogle, googleLigado, googleSalvo } from './google'

export const IOS = /iphone|ipad|ipod/i.test(navigator.userAgent), CEL = IOS || /android/i.test(navigator.userAgent)
const linkRuim = /[#&]error(_code)?=/.test(location.hash); if (linkRuim) history.replaceState(null, '', location.pathname)
export const G = () => <svg viewBox="0 0 48 48" className="size-5.5 shrink-0" aria-hidden><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.3 5.5-4.8 7.2l7.7 6C44.4 38 47 31.900 47 24.600z" /><path fill="#FBBC05" d="M10.500 28.600a14.500 14.500 0 0 1 0-9.200l-8-6.200a24 24 0 0 0 0 21.600l8-6.200z" /><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z" /></svg>
const T = { entrar: 'Entrar', criar: 'Criar conta', senha: 'Recuperar senha' }

export function Entrada() {
  const [m, setM] = useState(linkRuim ? 'entrar' : ''), [msg, setMsg] = useState(''), [pend, setPend] = useState(''), [goo, setGoo] = useState(googleSalvo), [ver, setVer] = useState(false), [parado] = useState(saiuParado)
  useEffect(() => { let vivo = true; googleLigado().then(x => vivo && setGoo(x)); return () => { vivo = false } }, [])
  const vai = x => { setM(x); setMsg(''); setPend(''); setVer(false); scrollTo(0, 0) }
  const faz = async v => {
    const us = !/@/.test(v.email || ''), email = m === 'entrar' ? emailDe(v.email || '') : (v.email || '').trim().toLowerCase(); if (m === 'senha' && us && v.email?.trim()) throw falha('Quem entra com usuário pede uma senha nova para a academia.'); if (!/^\S+@\S+\.\S+$/.test(email)) throw falha(m === 'entrar' ? 'Escreva seu e-mail ou usuário.' : 'Escreva um e-mail válido.')
    if (m === 'senha') { await ok(sb.auth.resetPasswordForEmail(email, { redirectTo: SITE })); return setMsg('Se este e-mail tiver conta, o link para criar uma senha nova chega em alguns minutos.') }
    if (m === 'criar') { const d = await ok(sb.auth.signUp({ email, password: await senhaNova(email, v.senha || ''), options: { emailRedirectTo: SITE } })); if (d.user && !d.session && d.user.identities?.length === 0) throw falha('Este e-mail já tem conta. Entre ou recupere a senha.'); if (!d.session) { setPend(email); setMsg('Enviamos um link para ' + email + '. Abra o e-mail e confirme para entrar. Se não achar, olhe no spam.') } return }
    await entraSenha(email, v.senha || '')
  }
  const google = goo && <Acao tipo="claro" className="min-h-14! w-full gap-3! text-lg" faz={entraGoogle}><G />Continuar com Google</Acao>, dono = SO_DONO && !CEL
  return <main className="flex min-h-dvh flex-col bg-black md:grid md:grid-cols-[1.1fr_1fr]">
    <div className={cx('capa relative overflow-hidden md:h-auto!', m ? 'h-[27dvh] shrink-0' : 'min-h-60 flex-1')}><img src="./capa.webp" alt="" className={cx('absolute inset-0 size-full object-cover md:object-[50%_40%]', m ? 'object-[50%_34%]' : 'object-[50%_30%]')} />
      {m && <button onClick={() => vai('')} aria-label="Voltar" className="absolute top-[max(12px,env(safe-area-inset-top))] left-3 grid size-11 place-items-center rounded-full bg-black/70 active:opacity-60 md:hidden"><ChevronLeft size={26} /></button>}</div>
    <div className={cx('entra relative mx-auto flex w-full max-w-md flex-col px-5 pb-[max(20px,env(safe-area-inset-bottom))] md:justify-center md:px-10 md:pt-10', m && 'flex-1')} key={m}>
      {!m ? <>{parado && <p role="status" className="mb-4 rounded-xl bg-white px-4 py-3 font-semibold text-black">Saímos da conta por segurança: ficou 1 hora sem uso.</p>}<h1 className="text-[64px] leading-[.92]">{dono ? 'Revolution Fit' : 'Bora treinar'}</h1><p className="mt-3 text-lg leading-snug text-sub">{dono ? 'Alunos, pagamentos e relatórios da academia em um só lugar.' : 'Sua ficha, o vídeo de cada exercício e a sua evolução, tudo na mão.'}</p>
        <div className="mt-6 grid gap-2.5">{google}<Botao tipo="lar" className="min-h-14! text-lg" onClick={() => vai('criar')}>Criar conta</Botao><Botao className="min-h-14! text-lg" onClick={() => vai('entrar')}>Já tenho conta</Botao></div></> : <>
        <h1 className="mt-1 mb-4 text-5xl">{T[m]}</h1>{linkRuim && !msg && m === 'entrar' && <Card className="mb-4"><p>O link do e-mail venceu ou já foi usado. Entre com sua senha ou peça um link novo em Esqueci a senha.</p></Card>}
        {msg ? <Card><p role="status">{msg}</p><div className="mt-4 flex flex-wrap gap-2"><Botao tipo="lar" onClick={() => vai('entrar')}>Já confirmei, entrar</Botao>{pend && <Acao feito="E-mail reenviado" faz={() => ok(sb.auth.resend({ type: 'signup', email: pend, options: { emailRedirectTo: SITE } }))}>Reenviar e-mail</Acao>}</div></Card> : <>
          {m === 'criar' && <p className="mb-4 text-sub">Já é aluno? Use o e-mail que você deu na academia.</p>}
          {goo && m !== 'senha' && <>{google}<p className="my-4 flex items-center gap-3 text-sm text-sub before:h-px before:flex-1 before:bg-linha after:h-px after:flex-1 after:bg-linha">{m === 'entrar' ? 'ou com e-mail ou usuário' : 'ou com e-mail'}</p></>}
          <Form ini={{}} salvar={faz} botao={m === 'senha' ? 'Enviar link' : T[m]} className="[&_button[type=submit]]:min-h-14 [&_button[type=submit]]:w-full [&_button[type=submit]]:text-lg">{c => <><Campo r={m === 'entrar' ? 'E-mail ou usuário' : 'E-mail'} type={m === 'entrar' ? 'text' : 'email'} className="col-span-2" {...c('email', { autoComplete: m === 'entrar' ? 'username' : 'email', inputMode: 'email', autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false })} />{m !== 'senha' && <div className="relative col-span-2"><Campo r={m === 'criar' ? 'Senha (8 ou mais, com letras e números)' : 'Senha'} type={ver ? 'text' : 'password'} {...c('senha', { autoComplete: m === 'criar' ? 'new-password' : 'current-password', autoCapitalize: 'none' })} /><button type="button" onClick={() => setVer(!ver)} aria-pressed={ver} aria-label="Mostrar o que digitei" className="absolute right-0.5 bottom-0.5 grid size-11 place-items-center text-sub">{ver ? <EyeOff size={20} /> : <Eye size={20} />}</button></div>}</>}</Form>
          <div className="mt-3 flex flex-wrap justify-center gap-x-3">{m === 'entrar' && <Botao tipo="texto" onClick={() => vai('senha')}>Esqueci a senha</Botao>}{m === 'entrar' ? <Botao tipo="texto" onClick={() => vai('criar')}>Criar conta</Botao> : <Botao tipo="texto" onClick={() => vai('entrar')}>Já tenho conta</Botao>}</div></>}</>}
      {!m && <div className="mt-4 empty:hidden"><Instalar />{!INSTALADO && CEL && !IOS && LOJAS.android && <a href={LOJAS.android} className="flex min-h-14 items-center justify-center rounded-xl border border-linha px-4 text-center font-semibold">Baixar para Android</a>}</div>}
      {m === 'criar' || !m ? <p className="mt-4 text-center text-sm text-sub">Ao criar conta, você aceita os <a className="inline-block py-1 text-white underline underline-offset-4" href={PAG + 'termos.html'} target="_blank" rel="noopener">termos de uso</a> e a <a className="inline-block py-1 text-white underline underline-offset-4" href={PAG + 'privacidade.html'} target="_blank" rel="noopener">política de privacidade</a>.</p> : <div className="mt-2 text-center"><Privacidade /></div>}</div></main>
}
