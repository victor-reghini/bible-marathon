# Bible Marathon

Aplicação web mobile-first e PWA para acompanhamento de leitura bíblica com múltiplos planos, previsão de conclusão, comunidades de leitura, suporte a 5 idiomas (PT, EN, ES, IT, FR), diário com humor e progresso detalhado por tradução (cânons de 66 e 73 livros).

## Arquitetura

O projeto segue Clean Architecture e princípios SOLID:

- `src/domain/`: Entidades, objetos de valor, interfaces de repositório e serviços puros de domínio (geração de cronogramas, recálculo, previsão de conclusão e cálculo de progresso por tradução).
- `src/application/`: DTOs Zod e casos de uso da aplicação.
- `src/infrastructure/`: Persistência com Drizzle ORM e NeonDB PostgreSQL (`schema.ts`, `seed.ts`, repositórios), verificação de tokens Firebase (`jose` JWKS) e Firebase Web SDK.
- `src/presentation/` e `src/app/`: Interface Next.js App Router mobile-first, PWA (`manifest.ts`, `public/sw.js`) e rotas de API REST.

## Scripts

- `npm run dev`: Inicia o servidor de desenvolvimento.
- `npm run build`: Gera o build de produção.
- `npm test`: Executa os testes unitários do domínio via Vitest.
- `npm run db:push`: Aplica o schema Drizzle no PostgreSQL (NeonDB).
- `npm run db:seed`: Popula os 73 livros bíblicos, 15 traduções e 4 planos públicos iniciais.
