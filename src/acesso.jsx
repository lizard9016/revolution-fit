// Entrar com usuário, para quem ainda não colocou o e-mail: o dono cria uma senha provisória e, na primeira entrada, a pessoa coloca o Gmail ou cria a senha dela
import { useEffect, useState } from 'react'
import { DEMO, falha, guardar, ler, ok, sb, semRede, sugere } from './lib'
import { Acao, Botao, Campo, Card, Centro, Form, Modal, useApp } from './ui'
import { G } from './entrada'
import { confereForte, entraSenha, senhaOk, sorteia } from './senha'
import { entraGoogle, googleLigado, googleSalvo } from './google'
import { sair } from './avisos'

const TROCA = 'rf-troca'
const chama = async corpo => {
  if (DEMO) throw falha('Na versão de teste não dá para criar acesso.')
  const { data, error } = await sb.functions.invoke('acesso', { body: corpo }); if (!error) return data
  const m = await error.context?.json?.().then(x => x.erro, () => ''); throw m ? falha(m) : error
}
// Troca o usuário pelo Gmail: guarda um código, entra com o Google e, na volta, entrega o código com a conta nova
async function comGoogle(de) { const codigo = await ok(sb.rpc('pedir_troca')); guardar(TROCA, { codigo, de, em: Date.now() }); await entraGoogle() }
let indo = null
export const terminaTroca = uid => indo ||= (async () => {
  const t = ler(TROCA); if (!t || t.de === uid) return; if (Date.now() - t.em > 12e5) return esqueceTroca()
  try { await ok(sb.rpc('concluir_troca', { p_codigo: t.codigo })); esqueceTroca() } catch (e) { if (!semRede(e)) esqueceTroca(); throw e }
})().finally(() => { indo = null })
export const esqueceTroca = () => guardar(TROCA, null) // saiu da conta no meio da troca: o código não pode cair em outra pessoa

const useGoogle = () => { const [g, setG] = useState(googleSalvo); useEffect(() => { let vivo = true; googleLigado().then(x => vivo && setG(x)); return () => { vivo = false } }, []); return g }
const BotaoGmail = ({ de }) => <Acao tipo="claro" className="min-h-14! w-full gap-3! text-lg" faz={() => comGoogle(de)}><G />Usar meu Gmail</Acao>

export function PrimeiraVez({ d, uid, recarregar }) {
  const { toast } = useApp(), goo = useGoogle()
  if (d.vencida) return <Centro><h1 className="mb-3">A senha provisória venceu</h1><p className="text-sub">Ela vale 7 dias. Peça outra para a academia e entre de novo com o usuário {d.usuario}.</p><Botao className="mt-5" onClick={sair}>Sair</Botao></Centro>
  return <Centro><h1 className="mb-2">Oi, {d.nome.split(' ')[0]}</h1><p className="text-sub">Você entrou com uma senha provisória. Escolha como vai entrar daqui para a frente.</p>
    {goo && <Card className="mt-5"><h2>Com o seu Gmail</h2><p className="mt-1 mb-3 text-sub">É o mais fácil: não precisa decorar senha.</p><BotaoGmail de={uid} /></Card>}
    <Card className="mt-4"><h2>{goo ? 'Ou com uma senha sua' : 'Crie a sua senha'}</h2><p className="mt-1 mb-3 text-sub">Você continua entrando com o usuário <b className="text-white">{d.usuario}</b>. Depois dá para colocar o Gmail no Perfil.</p>
      <Form ini={{}} botao="Salvar e entrar" salvar={async v => { senhaOk(v.senha); if (v.senha !== v.outra) throw falha('As duas senhas estão diferentes.'); await confereForte(v.senha); const { email } = await chama({ op: 'minha', senha: v.senha }); await entraSenha(email, v.senha); await recarregar(); toast('Senha criada') }}>{c => <><Campo r="Senha nova (8 ou mais, com letras e números)" type="password" className="col-span-2" {...c('senha', { autoComplete: 'new-password' })} /><Campo r="Repita a senha nova" type="password" className="col-span-2" {...c('outra', { autoComplete: 'new-password' })} /></>}</Form></Card>
    <Botao tipo="texto" className="mt-3" onClick={sair}>Sair</Botao></Centro>
}
// No Perfil de quem entra com usuário
export function MeuGmail() { const { eu } = useApp(), goo = useGoogle(); return <><p className="mb-3 text-sub">Com o Gmail você entra sem decorar senha e recupera o acesso sozinho. O usuário {eu.usuario} deixa de valer.</p>{goo ? <BotaoGmail de={eu.user_id} /> : <p className="text-sub">O login com o Google está desligado agora. Tente mais tarde.</p>}</> }

// O dono dá usuário e senha provisória para alguém da equipe
export function CriarAcesso({ p, fechar, salvo }) {
  const tem = p.user_id && p.usuario
  return <Modal titulo={tem ? 'Nova senha provisória' : 'Criar acesso'} sub={p.nome} fechar={fechar}><p className="mb-4 text-sub">{tem ? 'A senha atual para de funcionar na hora.' : 'Serve para quem ainda não colocou o e-mail.'} A senha provisória vale 7 dias. Na primeira entrada, a pessoa coloca o Gmail ou cria a senha dela.</p>
    <Form ini={{ usuario: p.usuario || sugere(p.nome), senha: sorteia() }} botao={tem ? 'Trocar senha' : 'Criar acesso'} salvar={async v => { if ((v.senha || '').length < 8) throw falha('A senha precisa de pelo menos 8 caracteres.'); const { usuario } = await chama({ op: 'criar', perfil: p.id, usuario: v.usuario, senha: v.senha }); await salvo({ ...p, usuario, senha: v.senha }) }}>{c => <><Campo r="Usuário" className="col-span-2" {...c('usuario', { autoCapitalize: 'none', autoComplete: 'off', spellCheck: false, disabled: !!tem })} /><Campo r="Senha provisória (esta foi sorteada, pode trocar)" type="text" className="col-span-2" {...c('senha', { autoCapitalize: 'none', autoComplete: 'off', spellCheck: false })} /></>}</Form></Modal>
}
