# cursoimunoterapiaalergia.com

Site estatico do Curso de Imunoterapia com Alergenos, publicado em Cloudflare Pages no dominio:

- https://cursoimunoterapiaalergia.com
- https://www.cursoimunoterapiaalergia.com

## Estrutura principal

- `index.html`: conteudo principal do site.
- `styles.css`: layout, responsividade e identidade visual.
- `script.js`: menu mobile, abas da programacao e playlist dos videos.
- `politica-de-cancelamento.html`: pagina auxiliar.
- `_headers`: cabecalhos usados pelo Cloudflare Pages.
- `assets/`: imagens, logos, fotos, capas e videos originais locais.

## Fotos e imagens

As fotos publicadas pelo Cloudflare Pages ficam em `assets/`.

- `assets/logos/`: logos e marcas.
- `assets/fotos-2025/`: galeria do Curso I.
- `assets/fotos-2026/`: galeria do Curso II.
- `assets/capas-videos/curso-i/`: capas dos videos do Curso I.
- `assets/capas-videos/curso-ii/`: capas dos videos do Curso II.
- `assets/professores/`: fotos dos professores e coordenacao.

Foto atual da secao do Dr. Fernando:

- `assets/professores/fernando-aarestrup-retrato-formal.jpg`

Importante: fotos e capas podem ir para o Pages normalmente. Evite imagens enormes; quando possivel, mantenha JPG/WebP otimizados.

## Videos

Os videos dos depoimentos NAO devem ser publicados pelo Cloudflare Pages.

Motivo: Cloudflare Pages aceita arquivos de ate 25 MiB. Os MP4 dos depoimentos sao grandes, alguns acima de 100 MiB, entao eles ficam no Cloudflare R2.

Bucket R2 usado:

- `cursoimunoterapiaalergia-videos`

URL publica R2 ativa:

- `https://pub-ebaf100c963047b7a4e2550c079813c4.r2.dev`

Estrutura dos videos no R2:

- `videos-2025/REELS__Depoimento_DrKennedy.mp4`
- `videos-2025/Depoimento_LeandroRabelo.mp4`
- `videos-2025/Reels__Depoimento_DrAloisio.mp4`
- `videos-2025/REELS__Depoimento_JoanaJansen.mp4`
- `videos-2025/Reels__Depoimento_DrAarstrup.mp4`
- `videos-2025/REELS__Depoimento_Fabiana e Jessica.mp4`
- `videos-2026/Depoimento___DraMariana_.mp4`
- `videos-2026/Depoimento__DraErika.mp4`
- `videos-2026/Depoimento__DrCarlosJaime.mp4`
- `videos-2026/Depoimento___DraPaloma.mp4`
- `videos-2026/Depoimento__DraDaniela.mp4`
- `videos-2026/Depoimento___DraRozanadeFatima.mp4`

No `index.html`, os videos devem apontar para URLs absolutas do R2, por exemplo:

```html
https://pub-ebaf100c963047b7a4e2550c079813c4.r2.dev/videos-2025/REELS__Depoimento_DrKennedy.mp4
```

Nao trocar esses links de volta para `assets/videos-2025/...` ou `assets/videos-2026/...`, senao os videos podem parar de tocar na versao publicada.

## Videos locais

As pastas abaixo podem conter copias locais/originais dos videos:

- `assets/videos-2025/`
- `assets/videos-2026/`

Essas pastas servem como acervo local, mas nao devem entrar na pasta final de deploy do Pages quando houver MP4 grande.

## Meta Pixel e Conversions API

O site usa Meta Pixel e Meta Conversions API para registrar `PageView`.

Pixel da Meta:

- `906343989147079`

Verificacao de dominio da Meta/Facebook:

- `q108huqr8cezua1wu34o7l4cxdxsy2`

Arquivos envolvidos:

- `index.html`: contem a meta tag de verificacao de dominio, o Meta Pixel do navegador e o envio para `/api/meta-event`.
- `functions/api/meta-event.js`: funcao segura do Cloudflare Pages que envia o evento para a Meta Conversions API.
- `functions/api/asaas-webhook.js`: webhook seguro do Asaas que envia `Purchase` para a Meta Conversions API quando uma cobranca de assinatura e paga.

### Como funciona

1. O navegador carrega o Meta Pixel.
2. O Pixel envia `PageView` pelo navegador.
3. O site tambem chama `/api/meta-event`.
4. A funcao do Cloudflare Pages recebe esse evento.
5. A funcao usa o segredo `META_CAPI_TOKEN` guardado na Cloudflare.
6. A funcao envia o mesmo `PageView` para a Meta Conversions API.

O `index.html` gera um `event_id` e usa o mesmo valor no Pixel e na Conversions API. Isso ajuda a Meta a deduplicar o evento, evitando contar duas vezes o mesmo `PageView`.

### Segredo da API

O token da Conversions API nunca deve ser colocado no `index.html`, `script.js`, README ou qualquer arquivo publico.

Na Cloudflare Pages, o segredo precisa existir com este nome exato:

- `META_CAPI_TOKEN`

Para cadastrar ou trocar o token pelo terminal, abra o PowerShell dentro da pasta do projeto e rode:

```powershell
$env:XDG_CONFIG_HOME = Join-Path (Get-Location) ".wrangler-config"
Remove-Item Env:CLOUDFLARE_API_TOKEN -ErrorAction SilentlyContinue
node node_modules\wrangler\bin\wrangler.js pages secret put META_CAPI_TOKEN --project-name cursoimunoterapiaalergia
```

Cole o token novo quando o Wrangler pedir o valor. Nao salve o token em arquivos locais.

Tambem e possivel cadastrar pelo painel da Cloudflare:

- Cloudflare Dashboard
- Pages
- Projeto `cursoimunoterapiaalergia`
- Settings
- Environment variables
- Production
- Adicionar `META_CAPI_TOKEN`

### Teste de eventos da Meta

Para testar a Conversions API no Events Manager, pode ser usado o segredo opcional:

- `META_TEST_EVENT_CODE`

Ele deve ser cadastrado como variavel/segredo de ambiente na Cloudflare Pages, da mesma forma que `META_CAPI_TOKEN`.

Quando `META_TEST_EVENT_CODE` existir, a funcao `functions/api/meta-event.js` envia esse codigo para a Meta. Para uso normal em producao, remova esse segredo depois do teste.

Teste recomendado:

1. Acesse Meta Events Manager.
2. Abra o Pixel `906343989147079`.
3. Va em Test events.
4. Abra `https://cursoimunoterapiaalergia.com`.
5. Confira se aparecem eventos `PageView` de Browser e Server.

Se aparecer somente Browser, verifique:

- se o segredo `META_CAPI_TOKEN` existe em Production;
- se o token novo tem permissao para a Conversions API do pixel correto;
- se a funcao `functions/api/meta-event.js` foi incluida na pasta de deploy;
- se o ultimo deploy do Cloudflare Pages compilou o Functions bundle.

## Asaas + Meta Purchase

O site tambem pode registrar compra confirmada a partir dos webhooks do Asaas.

### Como funciona

1. O cliente paga a assinatura no Asaas.
2. O Asaas chama `https://cursoimunoterapiaalergia.com/api/asaas-webhook`.
3. A funcao valida o header `asaas-access-token`.
4. Se o evento for `PAYMENT_RECEIVED` ou `PAYMENT_CONFIRMED`, a funcao envia `Purchase` para a Meta Conversions API.
5. O `id` do evento do Asaas e usado como `event_id` na Meta, ajudando a evitar duplicidade quando o Asaas reenviar o mesmo evento.
6. Antes de enviar para a Meta, a funcao confere se a cobranca pertence a um dos links de pagamento do curso publicados no site. Outras cobrancas da conta Asaas sao recebidas, mas ignoradas.

### Segredo do webhook

Na Cloudflare Pages, cadastre um segredo com este nome exato:

- `ASAAS_WEBHOOK_TOKEN`

Use um valor longo e aleatorio. Esse mesmo valor deve ser colocado no campo `authToken` do webhook no Asaas.

Para cadastrar pelo terminal:

```powershell
$env:XDG_CONFIG_HOME = Join-Path (Get-Location) ".wrangler-config"
Remove-Item Env:CLOUDFLARE_API_TOKEN -ErrorAction SilentlyContinue
node node_modules\wrangler\bin\wrangler.js pages secret put ASAAS_WEBHOOK_TOKEN --project-name cursoimunoterapiaalergia
```

### Configuracao no Asaas

No Asaas, crie um webhook apontando para:

```text
https://cursoimunoterapiaalergia.com/api/asaas-webhook
```

Configure o `authToken` com o mesmo valor de `ASAAS_WEBHOOK_TOKEN`.

Eventos recomendados:

- `PAYMENT_RECEIVED`
- `PAYMENT_CONFIRMED`

### Observacoes importantes

- O webhook depende tambem de `META_CAPI_TOKEN`, pois ele envia o evento para a Meta.
- Se `META_TEST_EVENT_CODE` estiver configurado, os eventos `Purchase` tambem entram no modo de teste da Meta.
- O filtro de links do curso fica em `COURSE_PAYMENT_LINK_MARKERS`, dentro de `functions/api/asaas-webhook.js`. Se trocar ou criar links de pagamento no Asaas, atualize essa lista e publique novamente.
- A funcao usa e-mail, telefone ou identificador externo do pagamento quando esses dados vierem no payload do Asaas. Se o Asaas enviar apenas o ID do cliente, a atribuicao na Meta pode ser mais fraca.
- Para atribuicao mais forte, o proximo passo e capturar `_fbp` e `_fbc` antes de redirecionar o cliente para o link do Asaas e associar esses dados ao pagamento.

## Como verificar videos antes de publicar

Verifique se os links do R2 respondem `200`:

```powershell
$base='https://pub-ebaf100c963047b7a4e2550c079813c4.r2.dev'
$paths=@(
  'videos-2025/REELS__Depoimento_DrKennedy.mp4',
  'videos-2026/Depoimento___DraMariana_.mp4'
)
foreach($p in $paths){
  Invoke-WebRequest -Uri "$base/$p" -Method Head -UseBasicParsing
}
```

## Como publicar

Este projeto e um site estatico. Nao ha build obrigatorio.

O projeto Pages na Cloudflare chama:

- `cursoimunoterapiaalergia`

Como a raiz do projeto contem arquivos auxiliares, backups, `node_modules`, cache e videos grandes, publique sempre uma pasta limpa.

Exemplo de preparo da pasta limpa:

```powershell
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$deployDir = Join-Path (Get-Location) ('.deploy-pages-public-' + $stamp)

Copy-Item -LiteralPath dist-pages-2027 -Destination $deployDir -Recurse
Copy-Item -LiteralPath index.html,styles.css,script.js,politica-de-cancelamento.html,_headers -Destination $deployDir -Force
Copy-Item -LiteralPath functions -Destination (Join-Path $deployDir 'functions') -Recurse -Force
Copy-Item -LiteralPath 'assets\professores\fernando-aarestrup-retrato-formal.jpg' -Destination (Join-Path $deployDir 'assets\professores') -Force

Get-ChildItem -LiteralPath $deployDir -Recurse -File |
  Where-Object { $_.Length -gt 25MB } |
  Select-Object FullName,Length
```

O ultimo comando deve retornar vazio. Se aparecer algum arquivo maior que 25 MiB, ele nao deve ser enviado ao Pages.

Deploy:

```powershell
node node_modules\wrangler\bin\wrangler.js pages deploy .deploy-pages-public-YYYYMMDD-HHMMSS --project-name cursoimunoterapiaalergia --branch main --commit-dirty=true --commit-message "Atualiza site"
```

Depois de publicar, confira:

```powershell
$url='https://cursoimunoterapiaalergia.com'
$html = (Invoke-WebRequest -Uri ($url + '?v=' + [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()) -UseBasicParsing).Content
$html.Contains('pub-ebaf100c963047b7a4e2550c079813c4.r2.dev')
```

O resultado deve ser `True`.

## Cuidados importantes

- Nao publicar a raiz inteira do projeto, porque ela contem `node_modules`, backups, caches e videos grandes.
- Nao incluir o arquivo `NUL` em deploy.
- Nao mover os videos grandes para Cloudflare Pages.
- Manter os links dos videos como URLs absolutas do R2.
- Manter `functions/` na pasta limpa de deploy, porque ela contem as rotas seguras da Meta Conversions API e do webhook do Asaas.
- Nunca colocar o token `META_CAPI_TOKEN` em arquivos publicos.
- Quando alterar fotos, garantir que o arquivo novo tambem seja copiado para a pasta limpa de deploy.
- Quando alterar `index.html`, `styles.css` ou `script.js`, sobrescrever esses arquivos na pasta limpa antes de publicar.

## Checklist antes de publicar

- Conferir se `index.html` aponta os videos para o R2.
- Conferir se o Pixel `906343989147079` continua no `index.html`.
- Conferir se `functions/api/meta-event.js` entrou na pasta limpa.
- Conferir se `functions/api/asaas-webhook.js` entrou na pasta limpa.
- Conferir se nao ha arquivos maiores que 25 MiB na pasta limpa.
- Abrir uma previa local e revisar visualmente as secoes alteradas.
- Publicar no projeto `cursoimunoterapiaalergia`.
- Verificar o dominio principal depois do deploy.
