# Carrera Track Builder

Aplicação estática em português. Abra dist/CarreraTrackBuilder.html no Chrome após o build, ou use o servidor local. O aplicativo começa com uma pista de exemplo Digital 132 e nenhuma peça atribuída ao usuário.

## Uso

- Em **Minha coleção**, registre quantidades físicas. Para outra linha, clique no nome da linha e crie uma coleção. A opção **Outra linha** aceita nomes livres.
- Em **Minha coleção** ou no menu de três pontos, clique em **Exportar biblioteca e pistas (JSON)**. O arquivo `carrera-biblioteca-e-pistas.json` inclui todas as pistas e o estoque independente de cada projeto, com peças avulsas, sets e caixas personalizadas. Para restaurar, use **Importar backup** no menu de três pontos. A confirmação substitui todas as coleções e pistas atuais.
- Limpe o exemplo com a lixeira. Clique em uma peça da biblioteca para encaixar na ponta ou arraste até o ponto vermelho (55 pixels). Escolha a direção das curvas abaixo da biblioteca. Selecione uma peça no desenho para inserir depois dela, inverter a curva ou excluir. O restante da sequência acompanha a edição.
- Pontos amarelos indicam itens faltantes. Clique na contagem de peças para ver a lista. **Só minha coleção** restringe novas inclusões e a geração. Não remove peças já colocadas.
- **Gerar pista** abre uma busca com prévia. Somente **Usar pista** substitui o traçado atual. Você pode desfazer essa alteração.
- O navegador salva automaticamente. Exporte backup antes de mudar de navegador, endereço ou arquivo. O armazenamento local de arquivos HTML pode variar entre navegadores.

## Gerar uma pista para a mesa

1. Selecione **Gerar pista**. Preencha a largura e a profundidade úteis em centímetros, descontando margens de segurança. Deixe um campo vazio para não restringir aquela direção. O navegador lembra as dimensões depois que você aceita uma pista.
2. **Só minha coleção** usa o estoque do projeto, somando peças avulsas, caixas e conjuntos personalizados. A opção começa ativa quando já há curvas cadastradas ou a restrição está ligada no editor. Desative para explorar opções e consultar faltantes. Ao confirmar, o editor adota a restrição escolhida.
   **Usar o máximo de peças** ativa **Só minha coleção** e faz uma busca adicional com preferência por peças curtas. Mostra primeiro o circuito válido com mais peças físicas entre os encontrados na área indicada. Uma chicane conta como duas metades. A volta ideal, se informada, desempata os resultados. Desmarcar **Só minha coleção** desativa essa prioridade.
3. **Variado** mistura formatos. **Clássico** usa curvas no mesmo sentido, **Técnico** acrescenta contracurvas e **Em 8** exige cruzamento com um trecho elevado. A saída ideal depende das peças disponíveis. Por exemplo, com 12 curvas 20571 e quatro retas 20509, teste 180 × 140 cm, Em 8, semente 41.
4. **Volta ideal** em metros ordena as soluções pela proximidade do comprimento médio dos dois trilhos. As dimensões e o estoque são limites obrigatórios quando informados. A busca considera orientações em intervalos de 15°. O retângulo tracejado mostra o espaço informado.
5. Navegue pelas opções com as setas ou **Outra**. Confira as medidas e abra **Ver lista** antes de confirmar. A mesma semente com o mesmo catálogo, estoque e opções reproduz a lista na mesma ordem. **Nova busca** muda a semente.
6. A busca local usa modelos geométricos com combinações aleatórias e retrocesso para encaixar as peças. Ela é limitada, pode ser cancelada e não esgota as possibilidades. Se não houver resultados, tente outra semente ou reveja os limites.

Os modelos de oito usam 720° de curvas no conjunto dos dois laços. Essa soma é necessária para estes modelos, mas não garante encaixe. O espaço calculado é a projeção das peças de pista, sem folgas externas, rampas, suportes, bordas extras ou carcaças dos periféricos. As medidas físicas são nominais.

## Montagem livre

Clique em **Sequencial** na barra do editor para alternar para **Livre**. Projetos antigos abrem em modo sequencial. O modo e a posição de cada peça ficam gravados no projeto e no backup.

- Arraste da biblioteca para a área de montagem ou escolha uma peça e toque no ponto de destino. Para criar outro trecho, posicione a primeira peça longe dos conectores da pista atual.
- Em **Peça**, arrastar ou girar solta apenas a peça escolhida. Em **Trecho**, o movimento inclui todas as peças conectadas. Segurar Shift ao começar a arrastar também move o trecho.
- Arraste a alça azul para girar ao redor do centro da peça selecionada ou use os botões de 15°. A rotação é independente do encaixe. Arraste a peça após girá-la para encaixar.
- **Soltar** desfaz as conexões dos dois lados da peça. **Dividir** abre somente a saída. Num circuito fechado, faça dois cortes para formar dois trechos. **Fechar** reconecta as pontas já alinhadas de um circuito aberto.
- Com **Snap** ligado, aproxime a saída vermelha de uma entrada azul livre ou vice-versa. A prévia verde indica a ligação ao soltar. A tolerância visual é de 26 pixels. Se a outra ponta também coincidir depois do alinhamento, as duas se conectam. Use Alt ao arrastar para suspender o encaixe ou Esc para cancelar o movimento.
- O botão **Trecho** no canto inferior esquerdo lista as distâncias por trecho. Os comprimentos do rodapé são do trecho selecionado. A área e o consumo de peças consideram o projeto inteiro.
- Para voltar, clique em **Livre**. Um trecho único vira uma sequência na ordem das conexões. Com vários trechos, escolha um para criar uma cópia sequencial. O original permanece disponível em Projetos.

Para verificar o editor em Chrome depois do build, execute `node free-smoke.mjs`.

## Catálogo e precisão

- Digital 132, Digital 124, Evolution e Exclusiv compartilham a geometria básica de pista. Códigos de [pista de referência Carrera](https://backend.carrera-toys.com/api/cms/download/333684) e [catálogo 2009–2010](https://www.slotcar-union.com/img/cms/gallery/catalogues/Anciens/CARRERA%20Catalog%202009-2010.pdf#page=32). O código comercial identifica o modelo do kit. Estoque por segmento. Consulte a seção de módulos digitais abaixo para a contagem de conjuntos.
- Para planejamento, adotamos largura nominal de 198 mm, centros de ranhura separados por [99 mm](https://www.freeslotter.de/index.php?thread/941716-adapterschiene-digital132-zu-profi-wie-am-besten-umsetzen/) e raios centrais estimados de 297, 495, 693 e 891 mm, derivados da largura e do [diâmetro externo de 198 cm do R4](https://www.slotcarscheune.de/?cat=c234_Carrera-Evolution-Carrera-Evolution-234.html). As dimensões são aproximadas, sem bordas adicionais ou folgas de montagem.
- GO!!!, GO!!! Plus e Digital 143 usam [códigos de catálogo](https://www.carreraclub.com/fileadmin/user_upload/downloads/Carrera_Catalogue_US_2012.pdf#page=122) e [medidas técnicas da comunidade](https://www.go143.de/technische-daten-der-go/). Aproximação de largura 114 mm e espaçamento de 60 mm.
- [FIRST](https://www.slotcar-union.com/en/straights/26499-carrera-first-track-pack-4007486670020.html) tem cadastro inicial de inventário. Para FIRST e outras famílias sem geometrias prontas de dois trilhos, é possível cadastrar uma reta e uma curva medidas pelo usuário. Essa dupla substitui a lista padrão do projeto. [HYBRID](https://carrera-hybrid.co.uk/track) não tem ranhuras e fica somente no inventário.
- No modo sequencial, a posição de cada peça deriva da sequência ordenada. No livre, cada peça salva coordenadas em milímetros, direção em radianos e o índice da peça ligada à sua saída. O eixo Y cresce para baixo e os ângulos positivos são horários. Fechamento com erro inferior a 0,01 mm e cosseno da diferença angular superior a 1 − 10⁻¹⁰. Colisão aproximada por quadriláteros de até 3°. O primeiro trilho fica à esquerda no sentido de montagem. O segundo fica à direita. Pista aberta exibe distâncias parciais.
- Limites atuais de 250 peças por projeto, com desvios internos aos módulos, sem ramificações livres, pontes ou validação elétrica. O fechamento indica apenas continuidade geométrica.

## Módulos Digital 132 e Digital 124

Em Digital 132, **Abrir exemplo digital** cria um projeto independente com o estoque zerado. Para incluir peças especiais ao gerar um circuito, marque **Incluir módulos digitais** na prévia. O gerador combina módulos retos e trocas em curvas com os demais segmentos conforme o estoque. Revalida a geometria após a montagem. Acessórios externos e bordas são de inserção manual.

- Em pista aberta, clique na peça para inserir. Em pista fechada, escolha um módulo digital e indique o trecho que ele substituirá. O editor oferece somente sequências contíguas de retas padrão sem acessórios ou, para uma troca em curva, uma reta padrão e a curva 1/60° no sentido correspondente. A substituição não atravessa a linha de partida.
- **Percursos** alterna entre passagem direta e desvio em cada módulo. A decisão vale para todos os carros que chegam pelo trilho compatível em cada volta. O painel mostra o trilho de chegada, a distância até retornar à origem ou a impossibilidade de retorno com essas decisões. A linha quadriculada define a origem, independentemente da localização da Control Unit.
- A troca dupla 30347 inverte ambos os caminhos quando ativa. A 30343 sai à esquerda e a 30345 à direita. As 30362–30365 têm sentido fixo e combinam uma reta com uma curva 1/60°. Referências no [catálogo Carrera](https://www.toy.cz/db/downloads/370_carrera_katalog_2023_original.pdf#page=90), na [composição da curva](https://www.carreraslots.com/slot-car/30362.html) e no [sentido de montagem](https://www.gokarli.de/Carrera-Digital-124-132-Spurwechselkurve-links-innen-nach-aussen-30362).
- O [Pit Lane 30356](https://www.slotcar-union.com/en/digital-tracks/778-carrera-digital-30356-pit-lane-4007486303560.html) ocupa três retas padrão. O desenho assume o desvio à esquerda no sentido das setas. A saída retorna ao mesmo trilho. A [extensão 30341](https://www.slotcar-union.com/en/digital-tracks/777-carrera-digital-30341-single-lane-straight-4007486303416.html) usa uma reta adicional 20509 e alonga o conjunto em 345 mm. Uma extensão por módulo nesta versão. A borda de boxes usa a extensão completa do desenho como aproximação.
- A contagem usa módulos digitais completos, mesmo quando vendidos em várias seções. O 30361 incluído no kit de boxes não é descontado novamente. Ele tem cadastro separado para unidades sobressalentes.
- Os caminhos alternativos são modelos geométricos estimados, identificados por ≈. O desenho e o cálculo usam a mesma interpolação cúbica de deslocamento lateral. A integração dobra a resolução até a diferença cair abaixo de 0,001 mm ou atingir 4096 segmentos. Essa tolerância numérica não representa a precisão física da peça.
- Para associar um acessório, selecione-o na biblioteca e escolha uma peça compatível. Repita para remover. O editor associa o conta-voltas e o AppConnect à Control Unit e o painel, a torre e o semáforo à Adapter Unit. Os símbolos são indicativos, sem dimensões dos equipamentos externos, validação de portas ou simulação eletrônica. Consulte os [requisitos do painel](https://carrera-toys.com/en-eu/products/20030353-driver-display) antes da montagem.
- Bordas de retas e curvas usam 100 mm nominais e entram no contorno de colisão. Cada reta aceita uma borda, com lado reversível. Cada curva padrão permite uma interna e uma externa. A categoria **Inventário** contém acessórios e geometrias ainda sem montagem no editor, como estreitamentos, chicane e curvas inclinadas.

## Desenvolvimento

Com Node.js 24, execute `npm ci` e `npm run dev`. Use `npm test` para o motor, `npm run build` para tipos e distribuição e `npm run smoke` após o build para testar no Chrome instalado. Execute também `node planner-smoke.mjs` para verificar o gerador no HTML portátil.

## GitHub Pages

Em um repositório GitHub, configure Settings → Pages → Source → GitHub Actions. O workflow em .github/workflows/pages.yml testa e compila pull requests e publica dist a partir de main. Os caminhos relativos funcionam em subpastas.


## Pista em 8

Na biblioteca, escolha **Pista em 8** e confirme em **Usar pista**. Para criar uma ponte manualmente, selecione cada peça que passa por cima e clique em **Elevar**. O contorno azul indica o nível superior. **Baixar** devolve a peça ao nível da base.

Os dois níveis são simbólicos. O cruzamento não conecta trilhos e só há alerta de sobreposição no mesmo nível. As distâncias seguem a geometria plana. Confira rampas, apoios e altura livre antes da montagem física.


