/* Primer Tm Calculator — nearest-neighbor (SantaLucia 1998) + salt correction. */
(function () {
  var Bio = MBT.bio;
  function calc(seq, oligoNM, naMM) {
    var nn = Bio.tmNearestNeighbor(seq, oligoNM, naMM);
    if (!nn.valid) return { tm: NaN, details: nn.reason };
    var gcTm = Bio.tmGC(Bio.sequence(seq), naMM);
    return { tm: +nn.tm.toFixed(1), details: [
      'Tm (nearest-neighbor): ' + nn.tm.toFixed(1) + ' °C', '',
      'Length: ' + nn.n + ' nt', 'GC content: ' + (nn.gc * 100).toFixed(1) + '%',
      'ΔH: ' + nn.dH.toFixed(1) + ' kcal/mol   ΔS: ' + nn.dS.toFixed(1) + ' cal/(mol·K)',
      'Cross-check (GC-rule Tm): ' + gcTm.toFixed(1) + ' °C', '',
      'Conditions: total strands ' + (oligoNM || 250) + ' nM, [Na⁺] ' + (naMM || 50) + ' mM.',
      'Model: SantaLucia 1998 unified NN + entropy salt correction.'
    ].join('\n') };
  }
  MBT.registerTool({
    id: 'tm-calculator', name: 'Primer Tm Calculator', category: 'Sequence Tools',
    description: 'Estimate the melting temperature of a perfectly matched DNA duplex.',
    inputs: [
      { name: 'seq', label: 'Primer sequence (5′→3′)', control: 'textarea', rows: 4, placeholder: 'e.g. GTAAAACGACGGCCAGT', hint: 'Unmodified DNA, A/C/G/T only.' },
      { name: 'oligo', label: 'Total strand concentration (nM)', control: 'number', default: 250, min: 0, step: 'any', socket: false, row: 'cond', flex: 1 },
      { name: 'na', label: 'Na⁺ (mM)', control: 'number', default: 50, min: 0, step: 'any', socket: false, row: 'cond', flex: 1 }
    ],
    outputs: [
      { name: 'tm', label: 'Tm (°C)', type: 'number' },
      { name: 'details', label: 'Details', type: 'text', mono: true }
    ],
    note: 'Assumes a perfectly matched DNA duplex in monovalent salt. Mg²⁺, additives and dNTPs require a different model.',
    compute: function (inp) { return calc(inp.seq, inp.oligo, inp.na); },
    doc: '<p>Uses the SantaLucia 1998 DNA nearest-neighbor parameters, terminal initiation terms, symmetry correction and monovalent-salt entropy correction. For equal amounts of two complementary strands, enter their summed concentration. For a self-complementary strand, enter its concentration once.</p><p>The concentration factor is C<sub>T</sub>/4 for two different strands and C<sub>T</sub> for a self-complementary strand. The GC-rule estimate is included for comparison.</p>',
    code: "for (step of adjacentPairs) { dH += NN[step].H; dS += NN[step].S; }\n" +
      "dH += init(first) + init(last);   dS += 0.368*(N-1)*ln([Na+]);\n" +
      "Tm = (dH*1000)/(dS + 1.987*ln(Coligo/4)) - 273.15;"
  });
})();
