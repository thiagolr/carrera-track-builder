# Carrera Track Builder

## Objetivo

Criar uma aplicação web em português do Brasil para planejar circuitos de autorama Carrera. O usuário deve poder cadastrar sua coleção, montar um circuito manualmente ou gerar um traçado aleatório, conferir a distância de cada trilho e descobrir quais peças faltam para montar o projeto físico.

Este arquivo orienta o trabalho em todo o projeto. Atualize-o quando uma decisão do usuário mudar as regras abaixo.

## Arquitetura e publicação

- Priorizar uma aplicação estática publicável no GitHub Pages, sem exigir conta, servidor próprio ou chaves de API para as funções principais.
- Para iniciar o projeto do zero, preferir TypeScript, React, Vite, SVG para o editor 2D e Vitest para testes. Manter os cálculos geométricos, o inventário e o gerador independentes da interface e do DOM.
- Separar os dados do catálogo do código. Acrescentar uma peça com geometria já suportada deve exigir apenas dados e testes.
- Salvar coleção e projetos localmente no navegador. Permitir exportar e importar JSON versionado, validando o arquivo antes de alterar dados existentes. Informar que os dados ficam naquele navegador e oferecer backup.
- Configurar os caminhos de recursos para funcionar em uma subpasta como /CarreraTrackBuilder/. Evitar rotas que exijam redirecionamento no servidor.
- Preparar GitHub Actions para validar alterações e publicar a versão estática da branch principal no GitHub Pages após os testes e o build. Documentar no README os comandos locais e a configuração necessária no repositório.

## Catálogo Carrera

- Exibir os nomes dos itens do catálogo em inglês. Manter a interface em português do Brasil e preservar os nomes cadastrados pelo usuário.

- Suportar todas as linhas Carrera e permitir selecionar a linha ao cadastrar cada coleção. Usar Digital 132 como referência inicial. Não presumir compatibilidade entre linhas, escalas ou sistemas elétricos. Manter disponíveis para inventário as linhas ainda sem geometria verificada.
- Usar identificador interno estável. Guardar código do fabricante como texto, preservando zeros iniciais, nome, família, escala, categoria, variantes, compatibilidades e fonte dos dados. Distinguir o código de uma embalagem da identificação de cada peça física.
- Cobrir retas, curvas de diferentes raios e ângulos, junções, adaptadores, trocas de pista, cruzamentos, desvios, pit lane, unidades de controle e acessórios. Permitir acessórios sem trilhos e registrar seus pontos de fixação quando aplicável.
- Verificar códigos e dimensões em documentação do fabricante, desenhos técnicos ou medições identificadas. Registrar a origem e o grau de certeza. Não inventar códigos, medidas ou conexões. Conservar itens incompletos no inventário e sinalizar o que falta para habilitar o encaixe ou o cálculo.
- Representar em coordenadas locais o contorno físico, os conectores, a posição e a direção de saída de cada trilho, os sentidos permitidos e os caminhos internos possíveis. Usar milímetros internamente e uma convenção documentada para os ângulos.
- Exibir a foto real de cada caixa diretamente na biblioteca, carregada sob demanda na fonte externa, sem redistribuir cópias no build. Manter o inventário utilizável sem conexão.
- Gerar desenhos a partir da geometria. Usar imagens externas apenas quando houver autorização de uso.

## Coleção e planejamento

- Permitir cadastrar carros na coleção de cada projeto e incluí-los no backup, separados do estoque de peças da pista.
- Oferecer catálogo de carros por linha com busca por nome ou código e fotos externas carregadas sob demanda. Preservar o cadastro manual.

- Permitir adicionar caixas e sets à biblioteca. Somar os componentes conhecidos à coleção conforme a quantidade de caixas, mantendo as peças avulsas separadas.
- Somar automaticamente os carros de composição conhecida conforme a quantidade de caixas. Preservar os carros avulsos ao reduzir ou remover caixas.

- Permitir busca por código e nome, filtros por família e categoria e edição de quantidades inteiras não negativas. Contar peças físicas, expandindo conjuntos apenas quando a composição for conhecida.
- Manter separados o catálogo, as quantidades possuídas e as instâncias colocadas no projeto. Editar um traçado nunca altera a coleção.
- No modo livre, permitir peças ausentes ou acima do estoque. Destacar essas ocorrências no desenho e em uma lista com código, nome, quantidade usada, disponível e faltante. Calcular faltante por item como max(0, usada − disponível).
- Oferecer também um modo limitado à coleção. Aplicar a mesma regra na montagem manual e na geração aleatória. Diferenciar falta de estoque de incompatibilidade física.

## Editor e encaixe automático

- Manter o modo sequencial e o modo de montagem livre. Na montagem livre, permitir manipular peças ou trechos inteiros e unir trechos por encaixe. Preservar todos os trechos ao retornar ao modo sequencial. A opção de restringir o estoque é independente do modo de montagem.

- Oferecer vista superior com zoom, deslocamento, grade opcional e indicação de escala. Permitir inserir, mover, girar, conectar, desconectar, excluir, desfazer e refazer. Suportar mouse e toque.
- Ao aproximar uma peça, localizar conectores livres compatíveis dentro de uma tolerância visual em pixels convertida conforme o zoom. Mostrar uma prévia do encaixe e permitir cancelá-lo.
- Calcular rotação e translação rígidas para coincidir as posições e opor as direções de saída. Verificar alinhamento e correspondência dos trilhos. Nunca deformar ou espelhar uma peça para forçar o encaixe.
- Registrar explicitamente as conexões confirmadas. Validar todos os encaixes afetados pela operação, inclusive o último ao fechar um circuito. Usar tolerâncias geométricas documentadas, independentes do zoom.
- Detectar colisões pelo contorno físico, admitindo contato nas bordas. Tratar cruzamentos próprios e passagens em níveis distintos conforme os dados das peças. Sinalizar sobreposições inválidas, pontas abertas e trechos isolados.

## Distâncias e validação

- Modelar cada trilho como um caminho pelo centro da respectiva ranhura. Percorrer as conexões a partir de uma linha de partida, preservando a identidade do percurso mesmo quando ele muda de lado.
- Para retas, usar o comprimento do caminho. Para arcos, usar o raio daquele trilho multiplicado pelo ângulo absoluto em radianos. Para trajetórias especiais, usar comprimento documentado ou integração da curva com erro controlado. Arredondar somente na apresentação em metros.
- Em trocas e bifurcações, distinguir caminhos diretos e alternativos. Identificar a rota usada em cada resultado e permitir escolher alternativas. Nunca somar caminhos mutuamente exclusivos nem atribuir uma distância única a uma rota ambígua.
- Mostrar a distância de cada trilho e a diferença entre percursos comparáveis. Se uma volta terminar em outro trilho, informar a troca e distinguir uma volta do percurso completo até retornar ao trilho inicial.
- Para circuitos abertos, exibir comprimentos parciais por trecho conectado. Se faltar geometria, identificar a peça e marcar o total como incompleto. Não tratar medidas desconhecidas como zero.

## Geração aleatória

- Disponibilizar uma ação “Gerar pista” executada no navegador. Aceitar modo de estoque, família compatível e, opcionalmente, área disponível, comprimento desejado e semente para reproduzir o resultado.
- Construir sequências de encaixes válidos com busca aleatória e retrocesso. Descartar cedo candidatos com colisões, peças incompatíveis, excesso de estoque no modo limitado ou dimensões fora da área.
- Reutilizar a validação do editor. Só apresentar como circuito fechado uma solução com fechamento geométrico e continuidade dos trilhos verificados. Exibir dimensões, distâncias e peças faltantes antes de substituir o projeto atual.
- Limitar a busca, permitir cancelamento e manter a interface responsiva. Se o limite for atingido, informar que nenhuma solução foi encontrada nas tentativas feitas e sugerir quais restrições rever. Preservar o projeto anterior.

## Ordem de implementação

1. Confirmar a família inicial, reunir fontes e validar um catálogo mínimo de retas e curvas com um circuito de referência.
2. Implementar coleção, persistência, editor com encaixe, contagem de faltantes e cálculo por trilho.
3. Incorporar peças especiais, percursos alternativos e acessórios conforme os dados forem verificados.
4. Implementar a geração aleatória usando as mesmas regras e validar a publicação no GitHub Pages.

## Critérios de entrega

- Testar uma circunferência sintética formada por quatro curvas de 90°. Para raios de 300 e 400 mm, esperar respectivamente 600π e 800π mm. Girar ou deslocar o conjunto não pode alterar os resultados.
- Testar encaixes em diferentes níveis de zoom, fechamento com desalinhamento, conectores ocupados, incompatibilidades, colisões, pistas abertas, troca de trilho e bifurcação.
- Com duas peças disponíveis e três usadas, mostrar uma faltante no modo livre e impedir a terceira no modo limitado. Verificar atualização após excluir, desfazer e refazer.
- Testar geração com semente fixa, estoque insuficiente, cancelamento e validação de cada solução. Verificar que salvar e reabrir preserva conexões, rotas e quantidades.
- Antes de concluir mudanças de código, executar os testes relevantes, a verificação de tipos e o build. Para mudanças visuais, verificar o fluxo em telas pequenas e grandes. Relatar o que foi verificado e qualquer limitação pendente.


## Passagens elevadas

- Permitir elevar e baixar peças para montar pistas em 8. Preservar os níveis ao salvar e reabrir. Cruzar em níveis distintos não cria conexão entre os trilhos.


## Equipamentos digitais

- Em Digital 132 e Digital 124, incluir uma Control Unit (#30352) em cada nova pista. Respeitar o estoque no modo limitado.
- Conectar automaticamente os acessórios disponíveis conforme os encaixes do catálogo. Usar a Adapter Unit disponível para Position Tower, Driver Display e Start Light.
