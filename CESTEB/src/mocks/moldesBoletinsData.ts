export interface LinhaCincoSemanas {
  municipio: string;
  praia: string;
  local: string;
  s1: string;
  s2: string;
  s3: string;
  s4: string;
  s5: string;
  subcategoria: 'EXCELENTE' | 'MUITO BOA' | 'SATISFATÓRIA' | 'IMPRÓPRIA';
  classificacao: 'PRÓPRIA' | 'IMPRÓPRIA' | 'SIST.BOA';
}

export interface LinhaClassificacaoAnual {
  localAmostragem: string;
  sistematicamenteBoa?: boolean;
  excelente?: number;
  muitoBoa?: number;
  satisfatoria?: number;
  impropria?: number;
  classificacaoAnual: 'ÓTIMA' | 'BOA' | 'REGULAR' | 'RUIM' | 'PÉSSIMA';
}

// Dados exatos extraídos de "Relatório resultados das 5 semanas.pdf" e "Boletim balneabilidade.pdf" (10/11/2026)
export const dadosMoldePraiasPaulistas: LinhaCincoSemanas[] = [
  // UBATUBA (35 praias)
  { municipio: 'UBATUBA', praia: 'PICINGUABA', local: 'MEIO DA PRAIA', s1: '96', s2: '152', s3: '11', s4: '67', s5: '296', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'LAGOA PRUMIRIM', local: 'MARGEM DA LAGOA', s1: '136', s2: '15', s3: '104', s4: '440', s5: '33', subcategoria: 'IMPRÓPRIA', classificacao: 'SIST.BOA' },
  { municipio: 'UBATUBA', praia: 'PRAIA DO PRUMIRIM', local: 'MEIO DA PRAIA', s1: '51', s2: '1', s3: '2', s4: '22', s5: '42', subcategoria: 'MUITO BOA', classificacao: 'SIST.BOA' },
  { municipio: 'UBATUBA', praia: 'FÉLIX', local: 'MEIO DA PRAIA', s1: '16', s2: '35', s3: '1', s4: '8', s5: '288', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'ITAMAMBUCA', local: 'EM FRENTE À R.TRÊS', s1: '1', s2: '19', s3: '1', s4: '1', s5: '64', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'RIO ITAMAMBUCA', local: 'FOZ DO RIO', s1: '64', s2: '216', s3: '22', s4: '86', s5: '400', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'VERMELHA DO NORTE', local: '200M AO SUL DA PRAIA', s1: '1', s2: '26', s3: '1', s4: '41', s5: '68', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'PEREQUÊ-AÇU', local: 'EM FRENTE À R. PEDRA NEGRA', s1: '36', s2: '51', s3: '7', s4: '12', s5: '620', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'IPEROIG', local: 'EM FRENTE AO CRUZEIRO', s1: '18', s2: '92', s3: '66', s4: '15', s5: '7', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'ITAGUÁ-AV. LEOVEGILDO, 240', local: 'EM FRENTE AO Nº 240 DA AV. LEOVEGILDO D. VIEIRA', s1: '20', s2: '212', s3: '21', s4: '69', s5: '272', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'ITAGUA-AV. LEOVEGILDO, 1724', local: 'EM FRENTE AO Nº 1724 DA AV. LEOVEGILDO D. VIEIRA', s1: '22', s2: '460', s3: '180', s4: '420', s5: '560', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'TENÓRIO', local: 'MEIO DA PRAIA', s1: '9', s2: '21', s3: '4', s4: '1', s5: '188', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'VERMELHA', local: 'MEIO DA PRAIA', s1: '2', s2: '9', s3: '1', s4: '1', s5: '232', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'GRANDE', local: 'EM FRENTE AO CORPO DE BOMBEIROS', s1: '32', s2: '38', s3: '2', s4: '4', s5: '660', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'TONINHAS', local: 'ENTRE A R. QUATRO E A R. DAS TONINHAS', s1: '1', s2: '6', s3: '4', s4: '2', s5: '136', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'ENSEADA', local: 'EM FRENTE À R. JOÃO VITÓRIO', s1: '1', s2: '172', s3: '1', s4: '11', s5: '104', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'SANTA RITA', local: 'MEIO DA PRAIA', s1: '46', s2: '81', s3: '30', s4: '38', s5: '41', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'PEREQUÊ-MIRIM', local: 'EM FRENTE À R. HENRIQUE ANTONIO DE JESUS', s1: '63', s2: '124', s3: '136', s4: '164', s5: '196', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'SUNUNGA', local: 'MEIO DA PRAIA', s1: '50', s2: '10', s3: '10', s4: '3', s5: '4', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'LÁZARO', local: 'MEIO DA PRAIA (CERCA DE 100M AO SUL)', s1: '128', s2: '72', s3: '9', s4: '16', s5: '116', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'DOMINGAS DIAS', local: 'MEIO DA PRAIA', s1: '5', s2: '10', s3: '11', s4: '1', s5: '3', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'DURA', local: 'EM FRENTE À R. G', s1: '2', s2: '54', s3: '1', s4: '2', s5: '7', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'FORTALEZA', local: '50 M A ESQUERDA DA R. CONDOMÍNIO', s1: '5', s2: '10', s3: '24', s4: '1', s5: '1', subcategoria: 'EXCELENTE', classificacao: 'SIST.BOA' },
  { municipio: 'UBATUBA', praia: 'LAGOINHA-AV. E. VELHO', local: 'EM FRENTE À AV. ENGENHO VELHO', s1: '32', s2: '124', s3: '1', s4: '2', s5: '184', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'LAGOINHA-CAMPING', local: 'AO LADO DO CAMPING', s1: '1', s2: '19', s3: '1', s4: '1', s5: '16', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'SAPÉ', local: 'MEIO DA PRAIA', s1: '56', s2: '13', s3: '5', s4: '7', s5: '11', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'MARANDUBA', local: 'MEIO DA PRAIA', s1: '58', s2: '15', s3: '9', s4: '6', s5: '22', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'PULSO', local: 'MEIO DA PRAIA', s1: '112', s2: '1', s3: '156', s4: '2', s5: '2', subcategoria: 'IMPRÓPRIA', classificacao: 'SIST.BOA' },
  { municipio: 'UBATUBA', praia: 'PRAIA DAS PALMAS - ILHA ANCHIETA', local: 'MEIO DA PRAIA', s1: '1', s2: '1', s3: '15', s4: '22', s5: '1', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'PRAIA DO SAPATEIRO - ILHA ANCHIETA', local: 'MEIO DA PRAIA', s1: '1', s2: '3', s3: '22', s4: '16', s5: '1', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'PRAIA DO PRESÍDIO - ILHA ANCHIETA', local: 'MEIO DA PRAIA', s1: '1', s2: '3', s3: '26', s4: '37', s5: '4', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'PRAINHA DO ENGENHO - ILHA ANCHIETA', local: 'MEIO DA PRAIA', s1: '10', s2: '7', s3: '1', s4: '45', s5: '9', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'PRAIA DE FORA - ILHA ANCHIETA', local: 'MEIO DA PRAIA', s1: '1', s2: '1', s3: '2', s4: '44', s5: '3', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'PRAIA DO SUL - ILHA ANCHIETA', local: 'MEIO DA PRAIA', s1: '17', s2: '1', s3: '22', s4: '1', s5: '1', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'UBATUBA', praia: 'PRAINHA DO LESTE - ILHA ANCHIETA', local: 'MEIO DA PRAIA', s1: '15', s2: '1', s3: '23', s4: '4', s5: '1', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },

  // CARAGUATATUBA (14 praias)
  { municipio: 'CARAGUATATUBA', praia: 'TABATINGA-RIO TABATINGA', local: 'CERCA DE 250M DO RIO TABATINGA', s1: '34', s2: '420', s3: '25', s4: '12', s5: '13', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },
  { municipio: 'CARAGUATATUBA', praia: 'TABATINGA-COND. GAIVOTAS', local: 'EM FRENTE AO ANEXO DO CONDOM. GAIVOTAS', s1: '144', s2: '6', s3: '1', s4: '1', s5: '2', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'CARAGUATATUBA', praia: 'MOCÓCA', local: 'EM FRENTE AO ACESSO DA PRAIA - KM 87,5', s1: '11', s2: '15', s3: '1', s4: '1', s5: '17', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'CARAGUATATUBA', praia: 'COCANHA', local: 'EM FRENTE À R. COLÔMBIA', s1: '35', s2: '84', s3: '236', s4: '6', s5: '13', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },
  { municipio: 'CARAGUATATUBA', praia: 'MASSAGUAÇU', local: 'EM FRENTE AO Nº 482 DA R. MARIA CARLOTA', s1: '6', s2: '92', s3: '2', s4: '1', s5: '1', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'CARAGUATATUBA', praia: 'CAPRICÓRNIO', local: 'EM FRENTE À AV. PAVÃO', s1: '1', s2: '6', s3: '3', s4: '1', s5: '1', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'CARAGUATATUBA', praia: 'LAGOA AZUL', local: 'RIO MASSAGUAÇU', s1: '31', s2: '24', s3: '58', s4: '168', s5: '62', subcategoria: 'SATISFATÓRIA', classificacao: 'SIST.BOA' },
  { municipio: 'CARAGUATATUBA', praia: 'MARTIM DE SÁ', local: 'EM FRENTE À R. HORÁCIO RODRIGUES', s1: '5', s2: '27', s3: '16', s4: '4', s5: '5', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'CARAGUATATUBA', praia: 'PRAINHA', local: 'MEIO DA PRAIA', s1: '40', s2: '236', s3: '96', s4: '104', s5: '43', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'CARAGUATATUBA', praia: 'CENTRO', local: 'EM FRENTE À PRAÇA DIÓGENES R. DE LIMA', s1: '20', s2: '132', s3: '15', s4: '188', s5: '29', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'CARAGUATATUBA', praia: 'INDAIÁ', local: 'EM FRENTE À AV. ALAGOAS', s1: '2', s2: '400', s3: '1', s4: '13', s5: '6', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'CARAGUATATUBA', praia: 'ARUAN', local: 'EM FRENTE AO Nº 1680 DA AV. ATLÂNTICA', s1: '18', s2: '11', s3: '1', s4: '1', s5: '3', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'CARAGUATATUBA', praia: 'PALMEIRAS', local: 'EM FRENTE AO Nº 246 DA AV. MIRAMAR', s1: '48', s2: '36', s3: '7', s4: '18', s5: '17', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },
  { municipio: 'CARAGUATATUBA', praia: 'PORTO NOVO', local: 'EM FRENTE AO TERMINAL TURÍSTICO', s1: '10', s2: '144', s3: '1', s4: '9', s5: '2', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },

  // SÃO SEBASTIÃO (30 praias)
  { municipio: 'SÃO SEBASTIÃO', praia: 'PRAINHA', local: '500M À DIREITA DO FINAL DA SERRA', s1: '13', s2: '32', s3: '13', s4: '9', s5: '19', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'CIGARRAS', local: '100M AO SUL DA PRAIA', s1: '22', s2: '76', s3: '11', s4: '16', s5: '1', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'SÃO FRANCISCO', local: 'EM FRENTE AO CONVENTO N.S. DO AMPARO', s1: '14', s2: '35', s3: '56', s4: '21', s5: '86', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'ARRASTÃO', local: 'EM FRENTE À AL. DAS CORVINAS', s1: '36', s2: '49', s3: '9', s4: '20', s5: '24', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'PONTAL DA CRUZ', local: 'EM FRENTE À AL. DA FANTASIA', s1: '7', s2: '128', s3: '3', s4: '74', s5: '400', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'DESERTA', local: 'EM FRENTE À AV. MANOEL HIPÓLITO DO REGO, 361', s1: '6', s2: '63', s3: '13', s4: '124', s5: '10', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'PORTO GRANDE', local: 'EM FRENTE À PRAÇA DA VELA', s1: '1', s2: '41', s3: '47', s4: '156', s5: '41', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'PRETA DO NORTE', local: 'MEIO DA PRAIA', s1: '4', s2: '7', s3: '74', s4: '75', s5: '480', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'GRANDE', local: 'MEIO DA PRAIA', s1: '1', s2: '69', s3: '1', s4: '24', s5: '112', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'BAREQUEÇABA', local: 'EM FRENTE À R. LUIZ ROLDANI', s1: '5', s2: '136', s3: '6', s4: '28', s5: '24', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'GUAECÁ', local: 'EM FRENTE À R. ARTHUR DE COSTA E SILVA', s1: '8', s2: '15', s3: '1', s4: '10', s5: '2', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'TOQUE-TOQUE GRANDE', local: 'EM FRENTE AO Nº 11 DA R. LÍDIO F. BUENO', s1: '4', s2: '42', s3: '8', s4: '2', s5: '11', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'TOQUE-TOQUE PEQUENO', local: 'EM FRENTE AO Nº 220 DA R. JOSÉ MENINO', s1: '184', s2: '108', s3: '92', s4: '208', s5: '216', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'SANTIAGO', local: 'NA ENTRADA DA PRAIA', s1: '10', s2: '19', s3: '12', s4: '9', s5: '38', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'PAÚBA', local: 'EM FRENTE À R. CINCO', s1: '3', s2: '37', s3: '2', s4: '8', s5: '82', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'MARESIAS - PRAÇA DO SURF', local: 'EM FRENTE À PRAÇA BENEDITO JOÃO TAVARES', s1: '6', s2: '192', s3: '12', s4: '11', s5: '33', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'MARESIAS - TRAVESSA QUINZE', local: 'EM FRENTE À TRAVESSA 15', s1: '1', s2: '33', s3: '1', s4: '2', s5: '1', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'BOIÇUCANGA', local: 'EM FRENTE À R. SGTO. FELISBINO T. DA SILVA', s1: '1', s2: '36', s3: '2', s4: '1', s5: '1', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'CAMBURIZINHO', local: 'MEIO DA PRAIA', s1: '2', s2: '4', s3: '1', s4: '1', s5: '1', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'CAMBURI', local: '200M À DIREITA DA R. JOSÉ INÁCIO', s1: '14', s2: '480', s3: '8', s4: '12', s5: '9', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'BALEIA', local: 'EM FRENTE À AV. BALEIA AZUL', s1: '1', s2: '15', s3: '1', s4: '1', s5: '1', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'SAÍ', local: '150M À DIREITA DA R. PONTAL', s1: '2', s2: '540', s3: '1', s4: '2', s5: '1', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'PRETA', local: 'MEIO DA PRAIA', s1: '1', s2: '14', s3: '1', s4: '2', s5: '2', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'JUQUEÍ-TRAV. SIMÃO FAUSTINO', local: 'EM FRENTE À TRAVESSA SIMÃO FAUSTINO', s1: '1', s2: '208', s3: '1', s4: '12', s5: '9', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'JUQUEÍ-R. CRISTIANA', local: 'EM FRENTE À R. CRISTIANA', s1: '1', s2: '51', s3: '1', s4: '2', s5: '3', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'UNA', local: 'EM FRENTE AO FINAL DA R. BRASÍLIA', s1: '16', s2: '244', s3: '4', s4: '4', s5: '2', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'ENGENHO', local: 'ENTRADA AO LADO DO COND. VILAREJO DO ENGENHO', s1: '1', s2: '49', s3: '1', s4: '1', s5: '1', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'JUREIA DO NORTE', local: 'EM FRENTE À PRAÇA TUPI', s1: '5', s2: '264', s3: '2', s4: '1', s5: '1', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'BORACEIA - NORTE', local: '100M AO NORTE DA PRAIA', s1: '6', s2: '196', s3: '1', s4: '48', s5: '4', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO SEBASTIÃO', praia: 'BORACEIA - RUA CUBATÃO', local: 'RUA CUBATÃO', s1: '1', s2: '292', s3: '1', s4: '3', s5: '3', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },

  // ILHABELA (19 praias)
  { municipio: 'ILHABELA', praia: 'ARMAÇÃO', local: 'AO LADO DA ESCOLA DE IATISMO', s1: '6', s2: '232', s3: '14', s4: '16', s5: '5', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'ILHABELA', praia: 'PINTO', local: 'MEIO DA PRAIA', s1: '7', s2: '128', s3: '4', s4: '108', s5: '25', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'ILHABELA', praia: 'SINO', local: 'MEIO DA PRAIA', s1: '45', s2: '176', s3: '1', s4: '9', s5: '2', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },
  { municipio: 'ILHABELA', praia: 'SIRIÚBA', local: 'MEIO DA PRAIA', s1: '47', s2: '232', s3: '3', s4: '28', s5: '8', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },
  { municipio: 'ILHABELA', praia: 'VIANA', local: 'MEIO DA PRAIA', s1: '92', s2: '520', s3: '9', s4: '89', s5: '104', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'ILHABELA', praia: 'BARREIROS NORTE', local: 'NORTE DA PRAIA', s1: '10', s2: '66', s3: '1', s4: '17', s5: '3', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'ILHABELA', praia: 'BARREIROS SUL', local: 'SUL DA PRAIA', s1: '25', s2: '148', s3: '2', s4: '8', s5: '72', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },
  { municipio: 'ILHABELA', praia: 'SACO DA CAPELA', local: 'EM FRENTE AO Nº 251 DA AV. PEDRO DE PAULA M.', s1: '4', s2: '152', s3: '1', s4: '4', s5: '20', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'ILHABELA', praia: 'ENGENHO D´ÁGUA', local: 'MEIO DA PRAIA', s1: '20', s2: '196', s3: '1', s4: '17', s5: '62', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },
  { municipio: 'ILHABELA', praia: 'ITAQUANDUBA', local: 'MEIO DA PRAIA', s1: '62', s2: '640', s3: '38', s4: '39', s5: '640', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'ILHABELA', praia: 'ITAGUAÇU', local: 'EM FRENTE AO Nº 681 DA AV. ALMIRANTE TAMANDARE', s1: '2', s2: '600', s3: '9', s4: '51', s5: '440', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'ILHABELA', praia: 'PEREQUÊ', local: 'EM FRENTE À R. FRANCISCO DE PAULA JESUS', s1: '2', s2: '700', s3: '2', s4: '20', s5: '20', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'ILHABELA', praia: 'ILHA DAS CABRAS', local: 'NO MEIO DA PRAIA', s1: '28', s2: '144', s3: '3', s4: '27', s5: '108', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'ILHABELA', praia: 'PORTINHO', local: 'MEIO DA PRAIA', s1: '64', s2: '244', s3: '10', s4: '26', s5: '31', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },
  { municipio: 'ILHABELA', praia: 'FEITICEIRA', local: 'MEIO DA PRAIA', s1: '5', s2: '248', s3: '59', s4: '35', s5: '41', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },
  { municipio: 'ILHABELA', praia: 'JULIÃO', local: 'MEIO DA PRAIA', s1: '12', s2: '272', s3: '13', s4: '17', s5: '14', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'ILHABELA', praia: 'GRANDE', local: 'EM FRENTE AO ILHABELA RESIDENCIAL PORTO SEGURO', s1: '9', s2: '156', s3: '3', s4: '7', s5: '1', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'ILHABELA', praia: 'CURRAL', local: 'MEIO DA PRAIA', s1: '8', s2: '176', s3: '3', s4: '18', s5: '23', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'ILHABELA', praia: 'VELOSO', local: '30 METROS À DIRETA DA ENTRADA DA PRAIA', s1: '8', s2: '216', s3: '2', s4: '39', s5: '29', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },

  // BERTIOGA (9 praias)
  { municipio: 'BERTIOGA', praia: 'BORACEIA - COLÉGIO MARISTA', local: 'COLÉGIO MARISTA', s1: '12', s2: '84', s3: '4', s4: '1', s5: '62', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },
  { municipio: 'BERTIOGA', praia: 'BORACEIA - SUL', local: '100M DA PONTA DO ITAGUÁ', s1: '5', s2: '88', s3: '31', s4: '11', s5: '23', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },
  { municipio: 'BERTIOGA', praia: 'GUARATUBA', local: 'MEIO DA PRAIA', s1: '5', s2: '31', s3: '1', s4: '1', s5: '41', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },
  { municipio: 'BERTIOGA', praia: 'SÃO LOURENÇO-PROX. MORRO', local: '100 DO MORRO DE SÃO LOURENÇO', s1: '72', s2: '74', s3: '13', s4: '7', s5: '112', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },
  { municipio: 'BERTIOGA', praia: 'SÃO LOURENÇO-LGO COQUEIROS', local: 'LARGO DOS COQUEIROS', s1: '34', s2: '23', s3: '2', s4: '12', s5: '109', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },
  { municipio: 'BERTIOGA', praia: 'ENSEADA-INDAIÁ', local: 'EM FRENTE À R. DANIEL FERREIRA', s1: '116', s2: '98', s3: '3', s4: '1', s5: '99', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },
  { municipio: 'BERTIOGA', praia: 'ENSEADA-VISTA LINDA', local: 'EM FRENTE À AV. NICOLAU MIGUEL OBIDI', s1: '96', s2: '30', s3: '3', s4: '3', s5: '21', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },
  { municipio: 'BERTIOGA', praia: 'ENSEADA-COL. SESC', local: 'EM FRENTE À COLÔNIA DO SESC', s1: '68', s2: '57', s3: '14', s4: '13', s5: '89', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },
  { municipio: 'BERTIOGA', praia: 'ENSEADA-R. R. COSTABILI', local: 'EM FRENTE À R. RAFAEL COSTABILI', s1: '73', s2: '109', s3: '5', s4: '109', s5: '40', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },

  // GUARUJÁ (12 praias)
  { municipio: 'GUARUJÁ', praia: 'IPORANGA', local: 'MEIO DA PRAIA', s1: '26', s2: '4', s3: '1', s4: '6', s5: '31', subcategoria: 'MUITO BOA', classificacao: 'SIST.BOA' },
  { municipio: 'GUARUJÁ', praia: 'PEREQUÊ', local: 'MEIO DA PRAIA', s1: '340', s2: '80', s3: '64', s4: '500', s5: '168', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'GUARUJÁ', praia: 'PERNAMBUCO', local: 'EM FRENTE À AV. DOS MANACÁS', s1: '20', s2: '55', s3: '1', s4: '200', s5: '19', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },
  { municipio: 'GUARUJÁ', praia: 'ENSEADA-ESTR. PERNAMBUCO', local: 'EM FRENTE À ESTRADA DE PERNAMBUCO', s1: '104', s2: '19', s3: '16', s4: '356', s5: '78', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'GUARUJÁ', praia: 'ENSEADA-AV. ATLÂNTICA', local: 'EM FRENTE À AV. ATLÂNTICA', s1: '55', s2: '24', s3: '1', s4: '124', s5: '103', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'GUARUJÁ', praia: 'ENSEADA-R. CHILE', local: 'EM FRENTE À R. CHILE', s1: '109', s2: '110', s3: '2', s4: '380', s5: '111', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'GUARUJÁ', praia: 'ENSEADA-AV. SANTA MARIA', local: 'EM FRENTE À AV. SANTA MARIA', s1: '106', s2: '58', s3: '17', s4: '392', s5: '123', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'GUARUJÁ', praia: 'PITANGUEIRAS-AV. PUGLISI', local: 'EM FRENTE À AV. PUGLISI', s1: '104', s2: '36', s3: '6', s4: '344', s5: '55', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'GUARUJÁ', praia: 'PITANGUEIRAS-R. S. VALADÃO', local: 'EM FRENTE À R. SILVIA VALADÃO AZEVEDO', s1: '26', s2: '29', s3: '6', s4: '256', s5: '74', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },
  { municipio: 'GUARUJÁ', praia: 'ASTÚRIAS', local: 'EM FRENTE AO Nº 570 DA AV. GAL. MONTEIRO', s1: '41', s2: '61', s3: '14', s4: '220', s5: '88', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },
  { municipio: 'GUARUJÁ', praia: 'TOMBO', local: 'EM FRENTE À R. NICOLAU LOPEZ', s1: '9', s2: '12', s3: '4', s4: '19', s5: '64', subcategoria: 'EXCELENTE', classificacao: 'PRÓPRIA' },
  { municipio: 'GUARUJÁ', praia: 'GUAIÚBA', local: 'EM FRENTE À R. MARINO MOTA', s1: '13', s2: '9', s3: '1', s4: '264', s5: '56', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },

  // CUBATÃO (1 praia)
  { municipio: 'CUBATÃO', praia: 'RIO PEREQUÊ', local: 'EM FRENTE AO TOBOÁGUA', s1: '122', s2: '26', s3: '41', s4: '46', s5: '76', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },

  // SANTOS (7 praias com *)
  { municipio: 'SANTOS', praia: '* PONTA DA PRAIA', local: 'EM FRENTE AO AQUÁRIO MUNICIPAL', s1: '86', s2: '312', s3: '24', s4: '252', s5: '360', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'SANTOS', praia: '* APARECIDA', local: 'EM FRENTE À R. GENERAL RONDON', s1: '106', s2: '276', s3: '20', s4: '204', s5: '220', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'SANTOS', praia: '* EMBARÉ', local: 'EM FRENTE AO Nº 48, ENTRE AS RUAS PE. VISCONTI E OSWALDO COCHRANE', s1: '82', s2: '284', s3: '24', s4: '228', s5: '260', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'SANTOS', praia: '* BOQUEIRÃO', local: 'EM FRENTE À R. ANGELO GUERRA', s1: '80', s2: '328', s3: '169', s4: '272', s5: '500', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'SANTOS', praia: '* GONZAGA', local: 'EM FRENTE À AV. ANA COSTA', s1: '160', s2: '136', s3: '87', s4: '160', s5: '380', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'SANTOS', praia: '* POMPEIA', local: 'EM FRENTE À R. OLAVO BILAC', s1: '186', s2: '232', s3: '196', s4: '256', s5: '1.200', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'SANTOS', praia: '* JOSÉ MENINO', local: 'EM FRENTE À R. FREDERICO OZANAN', s1: '134', s2: '196', s3: '56', s4: '180', s5: '260', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },

  // SÃO VICENTE (6 praias)
  { municipio: 'SÃO VICENTE', praia: 'PRAIA DA DIVISA', local: 'EM FRENTE À PEDRA DA FEITICEIRA', s1: '60', s2: '144', s3: '11', s4: '328', s5: '244', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'SÃO VICENTE', praia: 'ITARARÉ-POSTO 2', local: 'EM FRENTE AO POSTO 2 DE SALVAMENTO', s1: '76', s2: '35', s3: '11', s4: '33', s5: '200', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO VICENTE', praia: 'PRAIA DA ILHA PORCHAT', local: 'EM FRENTE À R. ONZE DE JUNHO', s1: '77', s2: '28', s3: '27', s4: '29', s5: '144', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },
  { municipio: 'SÃO VICENTE', praia: 'MILIONÁRIOS', local: 'EM FRENTE À R. PERO CORREA', s1: '340', s2: '180', s3: '268', s4: '160', s5: '660', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'SÃO VICENTE', praia: 'GONZAGUINHA', local: 'AV. EMBAIXADOR PEDRO DE TOLEDO, 191', s1: '420', s2: '224', s3: '144', s4: '192', s5: '400', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'SÃO VICENTE', praia: 'PRAINHA', local: 'EM FRENTE À AV. SANTINO BRITO', s1: '940', s2: '620', s3: '156', s4: '204', s5: '560', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },

  // PRAIA GRANDE (12 praias)
  { municipio: 'PRAIA GRANDE', praia: 'CANTO DO FORTE', local: 'EM FRENTE A AV. MAL. MASCARENHAS DE MORAIS', s1: '104', s2: '65', s3: '4', s4: '248', s5: '208', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'PRAIA GRANDE', praia: 'BOQUEIRÃO', local: 'ENTRE R. LONDRINA E R. PERNAMBUCO', s1: '92', s2: '88', s3: '2', s4: '323', s5: '220', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'PRAIA GRANDE', praia: 'GUILHERMINA', local: 'EM FRENTE À AV. DAS AMÉRICAS', s1: '444', s2: '100', s3: '8', s4: '408', s5: '284', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'PRAIA GRANDE', praia: 'AVIAÇÃO', local: 'ENTRE AV. SÃO PEDRO E AV. GAL. MARCONDES SALGADO', s1: '472', s2: '104', s3: '28', s4: '380', s5: '304', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'PRAIA GRANDE', praia: 'VILA TUPI', local: 'ENTRE R. TUPY E R. POTIGUARES', s1: '284', s2: '204', s3: '100', s4: '356', s5: '324', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'PRAIA GRANDE', praia: 'OCIAN', local: 'EM FRENTE À AV. D. PEDRO II', s1: '120', s2: '172', s3: '11', s4: '96', s5: '300', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'PRAIA GRANDE', praia: 'VILA MIRIM', local: 'EM FRENTE AO Nº 9000 DA AV. CASTELO BRANCO', s1: '116', s2: '284', s3: '7', s4: '440', s5: '276', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'PRAIA GRANDE', praia: 'MARACANÃ', local: 'ENTRE AV. CARLOS ALBERTO PERRONE E AV. ANITA BARRELLA', s1: '160', s2: '116', s3: '28', s4: '132', s5: '288', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'PRAIA GRANDE', praia: 'VILA CAIÇARA', local: 'EM FRENTE À AV. N. S. DE FÁTIMA', s1: '148', s2: '216', s3: '9', s4: '152', s5: '272', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'PRAIA GRANDE', praia: 'REAL', local: 'ENTRE R. AZALÉIA E R. SÃO LOURENÇO', s1: '228', s2: '84', s3: '8', s4: '248', s5: '224', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'PRAIA GRANDE', praia: 'FLÓRIDA', local: 'EM FRENTE A R. MANACÁS', s1: '148', s2: '52', s3: '80', s4: '436', s5: '324', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'PRAIA GRANDE', praia: 'JARDIM SOLEMAR', local: 'EM FRENTE A R. AUGUSTO DOS ANJOS', s1: '104', s2: '84', s3: '10', s4: '220', s5: '344', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },

  // MONGAGUÁ (7 praias)
  { municipio: 'MONGAGUÁ', praia: 'VILA SÃO PAULO', local: 'EM FRENTE À AV. DO MAR Nº 516', s1: '132', s2: '96', s3: '33', s4: '164', s5: '408', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'MONGAGUÁ', praia: 'CENTRAL', local: 'EM FRENTE AO POSTO DE SALVAMENTO', s1: '116', s2: '88', s3: '31', s4: '256', s5: '400', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'MONGAGUÁ', praia: 'VERA CRUZ', local: 'EM FRENTE À R. SETE DE SETEMBRO', s1: '84', s2: '180', s3: '28', s4: '120', s5: '452', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'MONGAGUÁ', praia: 'SANTA EUGÊNIA', local: 'EM FRENTE À AV. DO MAR Nº 5844', s1: '96', s2: '156', s3: '228', s4: '136', s5: '460', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'MONGAGUÁ', praia: 'ITAÓCA', local: 'EM FRENTE A R. CIDADE SÃO CARLOS', s1: '200', s2: '212', s3: '260', s4: '172', s5: '360', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'MONGAGUÁ', praia: 'AGENOR DE CAMPOS', local: 'EM FRENTE À AV. N. S. DE FÁTIMA', s1: '260', s2: '80', s3: '96', s4: '152', s5: '352', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'MONGAGUÁ', praia: 'FLÓRIDA MIRIM', local: 'ENTRE AS RUAS AMÉRICA E CENTRAL', s1: '60', s2: '108', s3: '51', s4: '160', s5: '316', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },

  // ITANHAÉM (12 praias)
  { municipio: 'ITANHAÉM', praia: 'CAMPOS ELÍSEOS', local: 'EM FRENTE À AL. CAMPOS ELÍSIOS', s1: '52', s2: '87', s3: '26', s4: '88', s5: '352', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },
  { municipio: 'ITANHAÉM', praia: 'JARDIM SUARÃO', local: 'EM FRENTE AO RESERVATÓRIO DA SABESP', s1: '70', s2: '59', s3: '26', s4: '59', s5: '304', subcategoria: 'SATISFATÓRIA', classificacao: 'PRÓPRIA' },
  { municipio: 'ITANHAÉM', praia: 'SUARÃO - AFPESP', local: 'EM FRENTE AO POSTO DE SALVAMENTO', s1: '41', s2: '112', s3: '11', s4: '204', s5: '332', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'ITANHAÉM', praia: 'PARQUE BALNEÁRIO', local: 'EM FRENTE À R. ERNESTO ZWARG', s1: '48', s2: '68', s3: '11', s4: '240', s5: '360', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'ITANHAÉM', praia: 'CENTRO', local: 'EM FRENTE À R. JOÃO MARIANO', s1: '45', s2: '120', s3: '103', s4: '212', s5: '408', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'ITANHAÉM', praia: 'PRAIA DOS PESCADORES', local: 'EM FRENTE AO Nº 147 DA R. PADRE ANCHIETA', s1: '57', s2: '98', s3: '86', s4: '212', s5: '340', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'ITANHAÉM', praia: 'SONHO', local: 'EM FRENTE AO POSTO DE SALVAMENTO', s1: '19', s2: '37', s3: '89', s4: '256', s5: '264', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'ITANHAÉM', praia: 'JARDIM CIBRATEL', local: 'EM FRENTE À AV. DESEMBAGADOR JUSTINO M. PINHEIRO', s1: '16', s2: '54', s3: '110', s4: '272', s5: '300', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'ITANHAÉM', praia: 'ESTÂNCIA BALNEÁRIA', local: 'EM FRENTE À AV. JOSÉ DE ANCHIETA', s1: '476', s2: '106', s3: '6', s4: '128', s5: '244', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'ITANHAÉM', praia: 'JARDIM SÃO FERNANDO', local: 'AV. PEDRO VALMOR DE ARAUJO C/ AV. EUROPA', s1: '488', s2: '28', s3: '2', s4: '200', s5: '212', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'ITANHAÉM', praia: 'BALNEÁRIO JD REGINA', local: 'ENTRE AS RUAS SÔNIA E MÁRCIA', s1: '98', s2: '126', s3: '74', s4: '244', s5: '280', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'ITANHAÉM', praia: 'BALNEÁRIO GAIVOTA', local: 'EM FRENTE A RUA DOS COQUEIROS', s1: '107', s2: '39', s3: '6', s4: '252', s5: '296', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },

  // PERUÍBE (6 praias)
  { municipio: 'PERUÍBE', praia: 'ICARAÍBA', local: 'EM FRENTE À R. ICARAÍBA', s1: '119', s2: '41', s3: '1', s4: '104', s5: '356', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'PERUÍBE', praia: 'PARQUE TURÍSTICO', local: 'EM FRENTE À R. DAS ORQUÍDEAS', s1: '106', s2: '28', s3: '5', s4: '124', s5: '412', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'PERUÍBE', praia: 'BALN. S. J. BATISTA', local: 'EM FRENTE À R. JOÃO SABINO', s1: '110', s2: '22', s3: '3', s4: '276', s5: '440', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'PERUÍBE', praia: 'CENTRO', local: 'EM FRENTE À AV. SÃO JOÃO', s1: '104', s2: '40', s3: '5', s4: '31', s5: '424', subcategoria: 'IMPRÓPRIA', classificacao: 'IMPRÓPRIA' },
  { municipio: 'PERUÍBE', praia: 'PRAINHA', local: 'MEIO DA PRAIA', s1: '21', s2: '36', s3: '5', s4: '35', s5: '73', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },
  { municipio: 'PERUÍBE', praia: 'GUARAÚ', local: 'EM FRENTE À AV. CENTRAL', s1: '31', s2: '3', s3: '4', s4: '29', s5: '56', subcategoria: 'MUITO BOA', classificacao: 'PRÓPRIA' },

  // IGUAPE (1 praia)
  { municipio: 'IGUAPE', praia: 'JUREIA', local: 'EM FRENTE À AV. PAPA JOÃO XXIII', s1: '14', s2: '4', s3: '176', s4: '71', s5: '1', subcategoria: 'EXCELENTE', classificacao: 'SIST.BOA' },

  // ILHA COMPRIDA (4 praias)
  { municipio: 'ILHA COMPRIDA', praia: 'BALNEÁRIO ADRIANA', local: 'EM FRENTE À AV. STA CATARINA', s1: '8', s2: '38', s3: '440', s4: '98', s5: '1', subcategoria: 'EXCELENTE', classificacao: 'SIST.BOA' },
  { municipio: 'ILHA COMPRIDA', praia: 'CENTRO', local: 'EM FRENTE À AV. COPACABANA', s1: '8', s2: '10', s3: '452', s4: '113', s5: '1', subcategoria: 'EXCELENTE', classificacao: 'SIST.BOA' },
  { municipio: 'ILHA COMPRIDA', praia: 'PONTAL', local: 'EM FRENTE À ENTRADA DA PRAIA', s1: '3', s2: '1', s3: '9', s4: '7', s5: '1', subcategoria: 'EXCELENTE', classificacao: 'SIST.BOA' },
  { municipio: 'ILHA COMPRIDA', praia: 'PRAINHA (BALSA)', local: 'NA SAÍDA DA BALSA', s1: '56', s2: '116', s3: '468', s4: '20', s5: '1', subcategoria: 'MUITO BOA', classificacao: 'SIST.BOA' },
];

// Dados exatos extraídos de "Layout relatório de classificações anuais.xlsx"
export const dadosMoldeClassificacoesAnuais: LinhaClassificacaoAnual[] = [
  { localAmostragem: 'PICINGUABA', excelente: 100, muitoBoa: 0, satisfatoria: 0, impropria: 0, classificacaoAnual: 'ÓTIMA' },
  { localAmostragem: 'LAGOA PRUMIRIM', sistematicamenteBoa: true, classificacaoAnual: 'BOA' },
  { localAmostragem: 'PRUMIRIM', sistematicamenteBoa: true, classificacaoAnual: 'BOA' },
  { localAmostragem: 'FÉLIX', excelente: 100, muitoBoa: 0, satisfatoria: 0, impropria: 0, classificacaoAnual: 'ÓTIMA' },
  { localAmostragem: 'ITAMAMBUCA', excelente: 100, muitoBoa: 0, satisfatoria: 0, impropria: 0, classificacaoAnual: 'ÓTIMA' },
  { localAmostragem: 'RIO ITAMAMBUCA', excelente: 0, muitoBoa: 0, satisfatoria: 25, impropria: 75, classificacaoAnual: 'PÉSSIMA' },
  { localAmostragem: 'VERMELHA DO NORTE', excelente: 100, muitoBoa: 0, satisfatoria: 0, impropria: 0, classificacaoAnual: 'ÓTIMA' },
  { localAmostragem: 'PEREQUÊ-AÇU', excelente: 50, muitoBoa: 50, satisfatoria: 0, impropria: 0, classificacaoAnual: 'BOA' },
  { localAmostragem: 'IPEROIG', excelente: 75, muitoBoa: 0, satisfatoria: 25, impropria: 0, classificacaoAnual: 'BOA' },
  { localAmostragem: 'ITAGUÁ - nº 240 da Av. Leovegildo D. Vieira', excelente: 0, muitoBoa: 0, satisfatoria: 0, impropria: 100, classificacaoAnual: 'PÉSSIMA' },
  { localAmostragem: 'ITAGUÁ - nº 1724 da Av. Leovegildo D. Vieira', excelente: 0, muitoBoa: 0, satisfatoria: 0, impropria: 100, classificacaoAnual: 'PÉSSIMA' },
  { localAmostragem: 'TENÓRIO', excelente: 25, muitoBoa: 75, satisfatoria: 0, impropria: 0, classificacaoAnual: 'BOA' },
  { localAmostragem: 'VERMELHA', excelente: 100, muitoBoa: 0, satisfatoria: 0, impropria: 0, classificacaoAnual: 'ÓTIMA' },
  { localAmostragem: 'GRANDE', excelente: 0, muitoBoa: 100, satisfatoria: 0, impropria: 0, classificacaoAnual: 'BOA' },
  { localAmostragem: 'TONINHAS', excelente: 100, muitoBoa: 0, satisfatoria: 0, impropria: 0, classificacaoAnual: 'ÓTIMA' },
  { localAmostragem: 'ENSEADA', excelente: 100, muitoBoa: 0, satisfatoria: 0, impropria: 0, classificacaoAnual: 'ÓTIMA' },
  { localAmostragem: 'SANTA RITA', excelente: 0, muitoBoa: 25, satisfatoria: 25, impropria: 50, classificacaoAnual: 'PÉSSIMA' },
  { localAmostragem: 'PEREQUÊ-MIRIM', excelente: 0, muitoBoa: 50, satisfatoria: 50, impropria: 0, classificacaoAnual: 'BOA' },
  { localAmostragem: 'SUNUNGA', excelente: 50, muitoBoa: 50, satisfatoria: 0, impropria: 0, classificacaoAnual: 'BOA' },
  { localAmostragem: 'LÁZARO', excelente: 75, muitoBoa: 25, satisfatoria: 0, impropria: 0, classificacaoAnual: 'BOA' },
  { localAmostragem: 'DOMINGAS DIAS', excelente: 100, muitoBoa: 0, satisfatoria: 0, impropria: 0, classificacaoAnual: 'ÓTIMA' },
  { localAmostragem: 'DURA', excelente: 100, muitoBoa: 0, satisfatoria: 0, impropria: 0, classificacaoAnual: 'ÓTIMA' },
  { localAmostragem: 'Fortaleza', sistematicamenteBoa: true, classificacaoAnual: 'RUIM' },
  { localAmostragem: 'LAGOINHA - Em frente a Av. Engenho Velho', excelente: 100, muitoBoa: 0, satisfatoria: 0, impropria: 0, classificacaoAnual: 'ÓTIMA' },
  { localAmostragem: 'LAGOINHA - Ao lado do camping', excelente: 100, muitoBoa: 0, satisfatoria: 0, impropria: 0, classificacaoAnual: 'ÓTIMA' },
  { localAmostragem: 'SAPÉ', excelente: 50, muitoBoa: 0, satisfatoria: 50, impropria: 0, classificacaoAnual: 'BOA' },
  { localAmostragem: 'MARANDUBA', excelente: 50, muitoBoa: 50, satisfatoria: 0, impropria: 0, classificacaoAnual: 'BOA' },
  { localAmostragem: 'PULSO', sistematicamenteBoa: true, classificacaoAnual: 'BOA' },
];
