# App Web - Revisão de Estudos – 6º ano

Aplicação web estática para **revisão de estudos por rodadas de questões**, pensada para um aluno do 6º ano do Ensino Fundamental II. Funciona no celular e no notebook, sem backend, sem build e sem dependências externas, e pode ser hospedada gratuitamente no Netlify.

O diferencial é o **motor de reformulação**: cada conceito tem várias formas de ser perguntado. Quando o aluno refaz a rodada, as questões voltam com **outro enunciado**, para que ele aprenda o conteúdo e não apenas decore a frase.

Essa aplicação pode ser reformulada e adaptada para outros níveis estudos como Ensino Fundamental I, Ensino Médio ou níveis acadêmicos.

---

## Funcionalidades

- **Configuração da rodada:** filtro por disciplina e por assunto, quantidade de questões (5, 10 ou todas as disponíveis) e escolha do modo.
- **Modo Treino:** mostra na hora se o aluno acertou ou errou e exibe uma explicação curta.
- **Modo Prova:** mostra o resultado apenas no final.
- **Dois tipos de questão:**
  - *Múltipla escolha*, com alternativas de resposta única.
  - *Relação de conceitos*, com Coluna A e Coluna B e alternativas como `1-B, 2-A, 3-C`. Funciona bem no toque do celular, sem arrastar e soltar.
- **Resultado final:** nota de 0 a 10, total de acertos e erros, e revisão de cada questão com a resposta marcada, a resposta correta e a explicação.
- **Refazer com Questões Reformuladas:** repete os mesmos conceitos com enunciados diferentes. Há a opção de começar pelas questões que o aluno errou.
- **Interface simples:** visual limpo, sem animações pesadas, mobile-first e centralizado (largura máxima de cerca de 720 px) no computador.

## Como funciona o motor de reformulação

Cada questão do banco tem um array `variacoes` com **3 formas** de perguntar o mesmo conceito.

1. **Primeira rodada:** as questões são sorteadas e embaralhadas. Cada questão aparece na **variação 0**, que é a pergunta original (por exemplo, a do caderno ou do livro). As alternativas são embaralhadas.
2. **"Refazer com Questões Reformuladas":** o app mantém os mesmos conceitos, embaralha a ordem das questões e escolhe obrigatoriamente uma **variação que ainda não foi usada** naquela questão. As alternativas são embaralhadas de novo. Quando todas as variações já foram usadas, o ciclo recomeça sem repetir a última.
3. **Priorizar os erros:** a opção "Começar pelas que errei" coloca as questões erradas no topo, embaralhadas entre si.

## Conteúdo atual

O banco inicial tem **126 questões** (378 variações), nas disciplinas:

| Disciplina | Questões |
|---|---|
| Língua Portuguesa | 45 |
| História | 31 |
| Ciências | 24 |
| Filosofia | 13 |
| Geografia | 13 |

As questões foram elaboradas a partir do material didático do 6º ano e das anotações e revisões de sala de aula. Novas disciplinas, como Matemática, podem ser adicionadas apenas editando o `questoes.json`.

## Estrutura do projeto

```
.
├── index.html      # estrutura das três telas (configuração, quiz, resultado)
├── style.css       # estilos responsivos (mobile-first)
├── app.js          # lógica: filtros, embaralhamento, variações, nota e revisão
├── questoes.json   # banco de questões
└── README.md
```

Tecnologias: HTML, CSS e JavaScript puros (*vanilla*). Nenhuma biblioteca e nenhum framework.

## Formato do `questoes.json`

```json
{
  "questoes": [
    {
      "id": "ge-setor-terciario",
      "tipo": "multipla_escolha",
      "disciplina": "Geografia",
      "assunto": "Setores da economia",
      "variacoes": [
        {
          "enunciado": "Qual setor engloba escolas, hospitais e supermercados?",
          "alternativas": ["Primário", "Secundário", "Terciário", "Agrícola"],
          "correta": 2,
          "explicacao": "Escolas, hospitais e supermercados oferecem comércio e serviços: é o setor terciário."
        }
      ]
    },
    {
      "id": "ci-mudancas-estado",
      "tipo": "relacao",
      "disciplina": "Ciências",
      "assunto": "Mudanças de estado físico",
      "variacoes": [
        {
          "enunciado": "Relacione cada mudança de estado (Coluna A) com a sua descrição (Coluna B).",
          "colunaA": ["Fusão", "Solidificação", "Vaporização"],
          "colunaB": ["líquido para gasoso", "sólido para líquido", "líquido para sólido"],
          "alternativas": ["1-B, 2-C, 3-A", "1-A, 2-B, 3-C", "1-C, 2-A, 3-B", "1-B, 2-A, 3-C"],
          "correta": 0,
          "explicacao": "Fusão: sólido para líquido (B). Solidificação: líquido para sólido (C). Vaporização: líquido para gasoso (A)."
        }
      ]
    }
  ]
}
```

**Campos**

| Campo | Descrição |
|---|---|
| `id` | Identificador único da questão. |
| `tipo` | `multipla_escolha` ou `relacao`. |
| `disciplina` / `assunto` | Usados nos filtros da tela inicial. |
| `variacoes` | Lista de formas de perguntar o mesmo conceito (recomendado: 3). |
| `enunciado` | Texto da pergunta. |
| `alternativas` | Lista de alternativas. |
| `correta` | Posição da alternativa correta na lista original, começando em 0. |
| `explicacao` | Texto exibido no Modo Treino e na revisão final. |
| `colunaA` / `colunaB` | Apenas em questões do tipo `relacao`. |

**Vários arquivos (opcional).** O `questoes.json` pode listar outros arquivos no campo `incluir`, e o app junta todos:

```json
{ "incluir": ["questoes-matematica.json"], "questoes": [] }
```

## Como executar localmente

O app carrega o `questoes.json` com `fetch`, então **não funciona abrindo o `index.html` direto** pelo explorador de arquivos. Use um servidor local:

```bash
# com Python
python -m http.server 8000
# depois acesse http://localhost:8000
```

Também funciona com a extensão **Live Server** do VS Code.

## Publicação no Netlify

1. Reúna `index.html`, `style.css`, `app.js` e `questoes.json` na mesma pasta.
2. Acesse [app.netlify.com/drop](https://app.netlify.com/drop) e arraste a pasta.
3. Para atualizar as questões, publique de novo (ou conecte o repositório do GitHub ao Netlify para publicar automaticamente a cada commit).

Não há etapa de build: o diretório de publicação é a raiz do projeto.

## Privacidade

A aplicação não tem backend, não usa cookies e não coleta nem armazena dados. Os resultados existem apenas na tela, durante o uso.

## Licença

Defina a licença do projeto aqui. Se o banco de questões for derivado de material didático protegido por direitos autorais, avalie manter o repositório privado ou publicar o código sem o `questoes.json`.
