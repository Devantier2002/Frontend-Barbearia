# Agenda da barbearia (frontend)

Agenda para o barbeiro organizar os horários do dia, controlar a situação de cada atendimento (agendado, concluído, faltou, cancelado), cadastrar serviços com preço e duração e acompanhar a receita do mês.

Frontend em React + Vite. O backend fica em outro repositório: [Backend-Barbearia](https://github.com/Devantier2002/Backend-Barbearia) (Express + Prisma + PostgreSQL).

## Estrutura

- `src/App.jsx` — estado e chamadas à API.
- `src/api.js` — camada de requisições (timeout, mensagens de erro em português).
- `src/components/` — telas e peças da interface (login, formulário, agenda do dia, calendário mensal, avisos).
- `src/utils/date.js` — funções de data e formatação.
- `src/utils/money.js`, `status.js`, `insights.js` — valores em R$ (guardados em centavos), situações do atendimento e cálculo do dashboard mensal (receita, ticket médio, faltas, serviços e horários de pico).
- `src/index.css` / `src/App.css` — tokens de design (cores, tipografia) e estilos.

## Rodando localmente

1. Suba o backend (veja o README dele). Ele precisa de um PostgreSQL e, para o login funcionar em `http://localhost`, de `COOKIE_SECURE=true` no `.env` do backend (o navegador rejeita cookie `SameSite=None` sem `Secure`).
2. Neste repositório:

```bash
npm install
npm run dev
```

Em desenvolvimento o front chama `/api/...` no próprio endereço e o Vite encaminha para o backend em `http://localhost:3001` (veja `vite.config.js`).

Na Vercel, o `vercel.json` encaminha `/api/*` para `https://backend-barbearia.vercel.app`. Assim o navegador conversa só com o domínio do front, e o cookie de login vira "do próprio site" (necessário para o Safari/iPhone). Para apontar direto para outro endereço, defina `VITE_API_BASE_URL` nas variáveis de ambiente (a antiga `VITE_API_URL` é ignorada).

## Scripts

- `npm run dev` — servidor de desenvolvimento.
- `npm run build` — build de produção em `dist/`.
- `npm run lint` — lint com oxlint.
