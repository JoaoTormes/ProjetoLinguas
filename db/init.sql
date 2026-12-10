-- Roda uma única vez, quando o volume do Postgres é criado.
-- Banco separado para os testes automáticos (eles apagam e recriam as tabelas).
CREATE DATABASE linguas_teste;
