# Sentinela - Anna Lu

Sistema web para atendimento, triagem, consulta, estoque e chamada de pacientes.

## Mapa do projeto

```text
api/                 adaptador para a API da Vercel
backend/             servidor Express e banco JSON local
frontend/            paginas HTML servidas como arquivos estaticos
  css/               estilos base e camada visual compartilhada
  js/                comportamento compartilhado entre paginas
package.json         comandos e dependencias Node
package-lock.json    versoes travadas das dependencias
vercel.json          roteamento especifico da Vercel
```

As pastas `api`, `backend` e `frontend` estao separadas conforme os destinos de deploy. As paginas ficam diretamente em `frontend/` porque os links entre elas e as regras do `vercel.json` usam esses caminhos; move-las exigiria atualizar todos os links e rewrites. Os estilos compartilhados ficam em `frontend/css/` e scripts compartilhados em `frontend/js/`.

## Executar localmente

Requer Node.js. Na raiz do projeto:

```powershell
npm ci
npm start
```

Abra `http://localhost:3000`. O servidor usa `PORT` quando definida pelo ambiente.

## Render

Crie um Web Service conectado ao repositorio e configure:

- Runtime: Node
- Build command: `npm ci`
- Start command: `npm start`

O arquivo `backend/db.json` contem dados locais e fica excluido do Git por seguranca. Se nao estiver presente, o servidor inicia com listas vazias, sem contas. Para preservar dados entre reinicios, use armazenamento persistente e configure o caminho do banco; a implementacao atual nao cria a conta administradora automaticamente.

## Antes de publicar

As rotas de dados ainda nao aplicam autenticacao por funcao, e a sessao visual no navegador nao substitui autorizacao no servidor. Nao use dados reais de pacientes ate implementar controle de acesso no backend e revisar senhas e dependencias.
