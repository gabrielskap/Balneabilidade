-- Domínio documentado AN BAL-045 / BAL-REF103. Validar contrato antes de aplicar.
-- Não carrega limites legais, classificações ou códigos corporativos inferidos.
INSERT INTO bal.TB_TipoColetaBaln (CodTipoColeta,DesTipoColeta) VALUES
(0,'Simples'),(1,'Composta'),(2,'Perfil'),(3,'Feita pelo cliente'),(4,'Inspeção/Vistoria');
