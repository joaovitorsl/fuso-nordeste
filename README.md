# Uma hora para viver

Painel independente para acompanhar a ideia legislativa de UTC−2 em RN, PB, PE, AL e SE. Os apoios são consultados na [página oficial do Senado](https://www12.senado.leg.br/ecidadania/visualizacaoideia?id=258092).

## Como funciona

- Os horários do sol valem para qualquer uma das 751 sedes municipais de RN, PB, PE, AL e SE (Fernando de Noronha fica de fora porque já usa UTC−2). A pessoa escolhe a cidade pela busca (as capitais aparecem como sugestão) ou pelo botão de localização. A posição é comparada com as cidades no próprio navegador e não é enviada a nenhum serviço. O endereço `?cidade=<código IBGE>` abre a página direto numa cidade.
- A abertura é um simulador com dois céus lado a lado sob o mesmo relógio: à esquerda o de hoje (UTC−3), à direita o com UTC−2, onde a mesma hora do relógio acontece uma hora antes em relação ao sol. Cada céu é desenhado a partir da altura real do sol, calculada com [SunCalc](https://github.com/mourner/suncalc). Começa na hora atual; a régua muda a hora nos dois céus e aceita arrastar por toque ou mouse em qualquer ponto, e setas pelo teclado. Dá para escolher hoje, 21 de junho ou 21 de dezembro. O dia só passa quando a pessoa toca em “Veja como seria”: um time-lapse que desacelera nas cenas do dia a dia e termina no pôr do sol com UTC−2, quando aparece o botão “Assinar no e-Cidadania”. A cor dos céus tinge o fundo da página inteira.
- O mapa de luz do ano calcula, dia a dia no ano corrente, noite, crepúsculo, nascer, dia e pôr do sol na cidade escolhida. O título e os números ao lado são gerados a partir desses cálculos.
- A seção Vozes mostra vídeos do Instagram sobre a ideia. A lista fica em `data/videos.json` (link do reel e @ do perfil); o build confere o formato e embute na página. As incorporações carregam só quando chegam perto da tela, e o rodapé avisa que o Instagram recebe o IP de quem as vê. Abaixo deles vêm posts do X, em `data/posts.json`: basta acrescentar `{"url": "link do post"}` e rodar `node scripts/build-posts.mjs`, que preenche nome, @, data e texto pelo oEmbed oficial do X. A página mostra só esse texto, em cartões e na ordem do arquivo, sem carregar nada do X.
- A seção de apoios compara esta ideia com sete ideias parecidas já encerradas no e-Cidadania (114844, 183008, 184030, 194272, 202987, 204281 e 215847), cujos apoios foram conferidos nas páginas oficiais em 27/11/2026.
- A grade de 20.000 pontos acende um ponto por apoio confirmado e se ajusta para não passar de cerca de 360 px de altura.
- A automação do GitHub consulta o Senado aproximadamente a cada 10 minutos, sujeita a atrasos e indisponibilidade. Se a conexão direta falhar, tenta pelo serviço independente cors.dev. Ela registra mudanças e, quando o valor permanece igual, registra uma medição pelo menos a cada hora em que for executada.
- O histórico gravado pela automação começou em 26/11/2026 e serve de valor de reserva quando a leitura ao vivo falha; ele não é exibido como gráfico, porque o agendamento do GitHub atrasa e não acompanharia o contador ao vivo. Nenhum apoiador é identificado.
- A contagem no site consulta a página pública do Senado através do serviço independente [cors.dev](https://cors.dev/docs) a cada minuto enquanto a página estiver aberta. O serviço recebe o endereço de internet de quem acessa e a URL pública consultada; nenhuma credencial é enviada. Se a consulta falhar, o site informa a falha e usa o último valor salvo quando necessário, sem apresentá-lo como atual.
- O [GoatCounter](https://www.goatcounter.com/help/privacy) mede visitas e cliques nos botões “Assinar” sem cookies de rastreamento. O serviço recebe dados técnicos, incluindo o endereço IP. A cidade escolhida não divide as estatísticas. O serviço ignora acessos locais por padrão e bloqueadores podem impedir a medição.
- O mapa de luz responde ao mouse e ao teclado (setas, Shift+setas, Home, End) e tem uma tabela equivalente. Quem pede menos movimento no sistema vê tudo sem animação.

## Como comparar anúncios no GoatCounter

Use um endereço diferente no campo de destino de cada anúncio. Os dois Reels podem usar estes links.

- [Reel do simulador](https://umahoraparaviver.com.br/?anuncio=ig-simulador-01)
- [Reel com o passo a passo](https://umahoraparaviver.com.br/?anuncio=ig-passo-a-passo-01)

Para uma nova rodada, troque `01` por `02`. Use um código público de até 64 caracteres, começando por letra ou número, com letras sem acento, números, hífens ou sublinhados. Nunca inclua dados de pessoas. Para abrir em uma cidade, acrescente, por exemplo, `&cidade=2504009`. O botão “Mandar para alguém” compartilha a cidade com `&via=mandar`, sem atribuir o acesso de quem recebeu a mensagem ao anúncio: essas visitas aparecem como `/?anuncio=mandar` e os cliques delas como `assinar/mandar`. Os toques no próprio botão aparecem no evento `compartilhar`. Para links de pessoa para pessoa (embaixadores, grupos, QR), prefira `via=` a `anuncio=`, que fica visível para quem recebe; os dois funcionam igual na medição, e `anuncio` tem prioridade.

No [painel](https://umahoraparaviver.goatcounter.com/), escolha o período e filtre **Pages** pelo código, por exemplo `ig-simulador-01`. É nessa seção que aparecem as duas contagens. A seção **Campaigns** continua mostrando as campanhas identificadas pelo próprio GoatCounter.

| Linha | O que o GoatCounter conta |
| --- | --- |
| `/?anuncio=ig-simulador-01` | Sessões que abriram o link |
| `assinar/ig-simulador-01` | Sessões que clicaram em pelo menos um dos quatro botões “Assinar” |

Divida a segunda contagem pela primeira para estimar a proporção de visitas com clique. O total do painel soma visitas e eventos. Mantenha **Settings → Data collection → Sessions** ativado. O [GoatCounter](https://www.goatcounter.com/help/sessions) agrupa repetições por caminho e sessão por até oito horas. Uma pessoa pode aparecer em mais de uma sessão ou em anúncios diferentes. Só o Senado confirma apoios e a medição por anúncio começa após a publicação.

O código `anuncio` tem prioridade. Sem ele, a página usa `ad_id` ou, na falta dele, combina `utm_source`, o código da campanha (`utm_campaign`, `campaign` ou `utm_id`) e `utm_content` quando disponíveis. Para distinguir dois vídeos na mesma campanha, informe um `anuncio` diferente em cada link. Uma origem como `utm_source=ig` ou um identificador de clique como `fbclid` por si só não identifica o anúncio. Sem código de anúncio ou campanha, continuam valendo as linhas históricas `/` e `apoiar`, esta última com todos os cliques, inclusive repetições.

## Desenvolvimento

Para testar a contagem do Senado e a integração com o GoatCounter sem enviar dados, rode `node scripts/test-live.mjs` e `node scripts/test-goatcounter.mjs`.

Requer Node.js 20 ou mais recente; não há dependências para instalar. Para criar o site estático localmente:

```sh
node scripts/update-history.mjs
node scripts/build-pages.mjs
```

Sirva a pasta `public/` usando um servidor HTTP local. `worker/page.html` contém a página editável. `data/cidades.json` vem da base Localidades do Brasil 2022 do IBGE. Para gerá-lo de novo, baixe `Localidades_Brasil_shp.zip` em <https://geoftp.ibge.gov.br/organizacao_do_territorio/estrutura_territorial/localidades/Localidades_do_Brasil/2022/>, extraia e rode `node scripts/build-cities.mjs caminho/BR_localidades_2022.dbf`. A população de cada município (Censo 2022) e os contornos dos estados vêm da API do IBGE: `node scripts/build-population.mjs` grava `data/populacao.json` e `data/estados.json`. O script confere o número de municípios de cada estado. O horizonte do topo da página também é de cada cidade: `node scripts/build-horizons.mjs` calcula, com o relevo SRTM dos [Terrain Tiles da AWS](https://registry.opendata.aws/terrain-tiles/), o ângulo do relevo visto de cada sede, de leste a oeste (com curvatura da Terra e refração), marca com mar os municípios da lista [Municípios Defrontantes com o Mar](https://www.ibge.gov.br/geociencias/organizacao-do-territorio/estrutura-territorial/24072-municipios-defrontantes-com-o-mar.html) do IBGE e guarda o [bioma predominante](https://geoftp.ibge.gov.br/informacoes_ambientais/estudos_ambientais/biomas/documentos/) de cada município (Caatinga ou Mata Atlântica), que define o contorno da vegetação. Grava `data/horizontes.json`; a altura das serras é exagerada no desenho para ficar visível, e as luzes que acendem à noite seguem a população do Censo. `data/history.json` é gerenciado pela automação: cada ponto contém o total confirmado pelo Senado e o horário de leitura, não o momento individual de cada apoio. Não substitua dados reais por estimativas sem sinalizá-las.

## Fontes e licenças

As coordenadas das sedes municipais são do [IBGE, Localidades do Brasil 2022](https://www.ibge.gov.br/geociencias/organizacao-do-territorio/estrutura-territorial/27385-localidades.html), em SIRGAS 2000. A biblioteca SunCalc é de Vladimir Agafonkin; licença em `vendor/suncalc-LICENSE.txt`. As fontes Mouse Memoirs e Sora vêm do Google Fonts, sob a SIL Open Font License. As faixas oficiais podem ser consultadas no [Observatório Nacional](https://www.gov.br/observatorio/pt-br/assuntos/areas-de-atuacao/tempo-e-frequencia/brasil). O projeto não é um site oficial do Senado.
