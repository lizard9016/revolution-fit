# Regras do aplicativo: site só para o dono, exclusão da própria conta e as funções nativas (com a ponte do Capacitor imitada).
# Rode depois de tela.py (usa a conta do Paulo que ficou no banco) e de compilar-app.sh teste.
import subprocess, time, json
from playwright.sync_api import sync_playwright as S
U = 'http://localhost:4000/'; er = []
def pg(b, **k): c = b.new_context(viewport={'width': 390, 'height': 844}, locale='pt-BR', **k); g = c.new_page(); g.set_default_timeout(7000); g.on('pageerror', lambda e: er.append(str(e))); return g
def entra(g, e): g.goto(U); g.get_by_label('E-mail').fill(e); g.get_by_label('Senha').fill('senha12345'); g.click('button[type=submit]')
with S() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    g = pg(b); g.route('**/config.js', lambda r: r.fulfill(content_type='text/javascript', body="window.RF_CONFIG={url:location.origin,chave:'publica',soDono:true,lojas:{iphone:'https://exemplo.com/i'}}"))
    entra(g, 'paulo@rev.com'); g.wait_for_selector('text=Agora abra o aplicativo'); assert g.locator('nav').count() == 0; g.wait_for_selector('text=Baixar para iPhone'); g.click('text=Sair'); entra(g, 'dono@rev.com'); g.wait_for_selector('text=alunos ativos'); print('site só para o dono')
    g = pg(b); entra(g, 'paulo@rev.com'); g.wait_for_selector('text=Olá, Paulo'); g.evaluate("location.hash='#/perfil'"); g.click('text=Excluir minha conta'); g.get_by_label('Escreva EXCLUIR').fill('sim'); g.click('text=Excluir para sempre'); g.wait_for_selector('text=Escreva EXCLUIR para confirmar.'); g.get_by_label('Escreva EXCLUIR').fill('excluir'); g.click('text=Excluir para sempre'); g.wait_for_selector('h1:has-text("Entrar")'); entra(g, 'paulo@rev.com'); g.wait_for_selector('text=E-mail ou senha incorretos'); print('conta excluída de verdade')
    # aplicativo de teste dentro da ponte nativa
    s = subprocess.Popen(['python3', '-m', 'http.server', '4900', '-d', 'app-web'], stderr=-3, stdout=-3); time.sleep(1); ch = []
    try:
        ponte = open('node_modules/@capacitor/android/capacitor/src/main/assets/native-bridge.js').read()
        c = b.new_context(viewport={'width': 390, 'height': 844}, locale='pt-BR', has_touch=True, is_mobile=True); g = c.new_page(); g.set_default_timeout(7000); g.on('pageerror', lambda e: er.append(str(e))); g.expose_function('__ch', lambda m: ch.append(json.loads(m)))
        nomes = {'App': ['minimizeApp'], 'Haptics': ['impact', 'notification'], 'LocalNotifications': ['cancel', 'schedule', 'checkPermissions', 'requestPermissions'], 'SplashScreen': ['hide'], 'Filesystem': ['writeFile'], 'Share': ['share']}
        H = [{'name': n, 'methods': [{'name': 'addListener', 'rtype': 'callback'}, {'name': 'removeListener'}] + [{'name': m, 'rtype': 'promise'} for m in M]} for n, M in nomes.items()]
        g.add_init_script("window.androidBridge={postMessage(m){__ch(m);const d=JSON.parse(m);if(d.pluginId==='App'&&d.methodName==='addListener')window.__volta=()=>Capacitor.fromNative({callbackId:d.callbackId,pluginId:'App',methodName:'addListener',success:true,save:true,data:{canGoBack:true}});else setTimeout(()=>Capacitor.fromNative({callbackId:d.callbackId,pluginId:d.pluginId,methodName:d.methodName,success:true,data:{display:'granted',uri:'file:///x.csv'}}),5)}};" + ponte + ";window.Capacitor.PluginHeaders=" + json.dumps(H))
        g.goto('http://localhost:4900'); g.wait_for_selector('text=Testar como'); assert g.locator('text=Instale no celular').count() == 0; g.click('button:has-text("Treino do dia")'); g.wait_for_selector('text=Começar treino')
        g.locator('nav').get_by_text('Perfil').click(); g.click('text=Lembrete de treino'); g.get_by_label('Horário').fill('18:30'); g.wait_for_selector('text=Lembrete ligado'); L = [m for m in ch if m['pluginId'] == 'LocalNotifications' and m['methodName'] == 'schedule'][-1]['options']['notifications']; assert L and all(1 <= n['schedule']['on']['weekday'] <= 7 and n['schedule']['on']['hour'] == 18 for n in L), L; print('lembrete em', len(L), 'dias')
        g.locator('nav').get_by_text('Início').click(); g.click('text=Começar treino'); g.get_by_role('button', name='Começar', exact=True).click(); g.wait_for_function("document.querySelector('dialog video')?.currentTime>0.2"); g.click('text=Fiz a série 1'); g.wait_for_timeout(500); D = [m for m in ch if m['methodName'] == 'schedule'][-1]['options']['notifications'][0]; assert D['title'] == 'Descanso acabou', D; assert any(m['methodName'] == 'impact' for m in ch); g.click('text=Parar'); g.wait_for_timeout(300); assert [m for m in ch if m['pluginId'] == 'LocalNotifications'][-1]['methodName'] in ('cancel', 'checkPermissions'); print('descanso avisa e vibra')
        g.evaluate('__volta()'); g.wait_for_timeout(300); assert g.locator('dialog[open]').count() == 0; g.evaluate('__volta()'); g.wait_for_selector('h1:has-text("Minha ficha")'); g.evaluate('__volta()'); g.wait_for_selector('h1:has-text(", ")'); g.evaluate('__volta()'); g.wait_for_timeout(200); assert ch[-1]['methodName'] == 'minimizeApp', ch[-1]; print('botão voltar')
        g.click('[aria-label="Trocar painel"]'); g.click('button:has-text("Dono da academia")'); g.locator('nav').get_by_text('Relatórios').click(); g.click('text=Baixar planilha >> nth=0'); g.wait_for_timeout(500); assert ch[-1]['methodName'] == 'share', ch[-1]; print('planilha compartilhada')
        g.click('[aria-label="Trocar painel"]'); g.click('button:has-text("Treino do dia")'); g.locator('nav').get_by_text('Perfil').click(); g.click('text=Excluir minha conta'); g.get_by_label('Escreva EXCLUIR').fill('EXCLUIR'); g.click('text=Excluir para sempre'); g.wait_for_selector('text=Testar como'); print('exclusão no teste')
        assert any(m['methodName'] == 'hide' for m in ch); g.screenshot(path='/tmp/app.png')
    except Exception as e: g.screenshot(path='/tmp/app.png'); raise
    finally: s.kill()
print('ERROS', er)
