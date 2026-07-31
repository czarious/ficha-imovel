# Ficha Técnica de Imóveis

Proptech imobiliária para captação e consulta de imóveis com ficha técnica profunda. Projeto pessoal em produção desde Maio/2026, utilizado por parceiros corretores em Ribeirão Preto/SP.

**Demo ao vivo:** [czarious.github.io/ficha-imovel](https://czarious.github.io/ficha-imovel/)

---

## O que é

Duas partes integradas sem backend próprio:

**Ficha de Coleta** (`f-ficha.html`) — formulário com 100+ campos organizados por categoria (localização, cômodos, áreas, infraestrutura, custos, dados jurídicos). Calcula áreas automaticamente, geocodifica o endereço via CEP e exporta para `.xlsx` com nome padronizado.

**Portal de Consulta** (`index.html`) — importa os Excel, armazena no Google Drive via API, exibe os imóveis com filtros em cascata, busca livre, mapa interativo e integração WhatsApp.

---

## Funcionalidades

### Ficha de coleta
- 100+ campos com accordion por categoria, tooltips com definições técnicas (ABNT NBR 12.721, Lei nº 4.591/64)
- Cálculo automático de área total em tempo real com comprovante visível
- Cômodos dinâmicos sem limite — adicionar/remover com numeração automática e cache de dados
- Suporte a suítes: banheiro interno com campos específicos ao marcar "É suíte"
- Edificações separadas para imóveis rurais/industriais (chácara, galpão, prédio)
- Geocodificação automática ao digitar CEP (Nominatim/OSM)
- Exporta `FT_{CEP}_{Numero}_{Complemento}.xlsx` — padrão de contrato com parceiros

### Portal de consulta
- Importação com validação 6-check e deduplicação por chave composta (CEP + Número + Complemento)
- Modal de conflito ao importar imóvel já existente — atualizar ou cancelar
- Filtros em cascata: estado → cidade → tipo → cômodos mínimos → modalidade
- Busca livre em tempo real por rua, bairro, cidade ou CEP
- Mapa interativo com PIN via Leaflet + OpenStreetMap (sem chave de API)
- Botão WhatsApp flutuante com mensagem pré-preenchida com endereço
- Compartilhamento por link direto para ficha de detalhe
- Changelog versionado embutido no próprio app

---

## Arquitetura

```
Ficha (f-ficha.html)
  └─ exporta → FT_CEP_Num_Comp.xlsx

Importação (cadastro.html)
  ├─ parse + validação (p-parser.js)
  ├─ deduplicação
  └─ salva no Google Drive (p-storage.js)

Portal (index.html)
  ├─ carrega imóveis do Drive (API pública, sem login)
  ├─ filtragem em memória (p-filtros.js)
  └─ cards (p-cards.js)

Detalhe (p-imovel.html)
  ├─ render completo (p-render.js)
  ├─ mapa Leaflet/OSM (p-mapa.js)
  └─ ações: link, WhatsApp, excluir
```

**Google Drive como banco de dados:** cada imóvel é um `.xlsx` público na Drive. Portal lê via API Key (sem login), importação escreve via OAuth 2.0. Elimina backend, infraestrutura e custos de hospedagem.

---

## Tech stack

| Camada | Tecnologia |
|---|---|
| Frontend | HTML + CSS + JavaScript puro (sem framework, sem build) |
| Excel | SheetJS (CDN) |
| Mapa | Leaflet + OpenStreetMap + Nominatim |
| Armazenamento | Google Drive API v3 + OAuth 2.0 |
| Deploy | GitHub Pages |

14 módulos JavaScript organizados por prefixo: `f-` (ficha) · `p-` (portal) · `g-` (compartilhado).

---

## Como rodar localmente

1. Clonar o repositório
2. Abrir no VS Code
3. Botão direito em `f-ficha.html` ou `index.html` → **Open with Live Server**
4. Acessar `http://127.0.0.1:5500/`

> Abrir os arquivos diretamente no navegador (`file:///...`) não funciona — os `fetch()` locais falham por CORS.

Por padrão o modo teste está ativo (`DADOS_TESTE = true` em `dados/config-teste.js`), carregando dados fictícios locais sem consumir quota da Drive API.
