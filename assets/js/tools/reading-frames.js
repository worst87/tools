/* ORF Finder & Reading Frames — finds the coding region for you.
 *
 * "I just want to find the ORF": this scans all six frames for AUG…STOP and
 * shows the longest open reading frame with its start and stop codons clearly
 * bracketed, the flanking UTRs, and the protein. The full six-frame view is
 * provided below with a plain-language legend. */
(function () {
  var Bio = MBT.bio;

  function analyse(seq, isRna) {
    var input = Bio.sequence(seq);
    var fwd = isRna ? Bio.transcribe(input) : Bio.reverseTranscribe(input);
    if (!fwd) return { report: '', protein: '', orf: '', frames: '' };
    var rev = Bio.reverseComplement(fwd, isRna), n = fwd.length;
    var orfs = Bio.findOrfs(fwd, isRna);

    // --- best ORF report with start/stop marked + flanks ---
    var report;
    if (!orfs.length) {
      report = 'No ORF found (no AUG…stop in any of the 6 frames).';
    } else {
      var o = orfs[0];
      var plus = o.frame.charAt(0) === '+';
      var strand = plus ? fwd : rev;
      var sStart = plus ? (o.ntStart - 1) : (n - o.ntEnd);
      var sEnd = sStart + o.dna.length;
      var pre = strand.slice(0, sStart), post = strand.slice(sEnd);
      var start3 = o.dna.slice(0, 3), stop3 = o.dna.slice(-3);
      var marked = '[' + start3 + ']' + o.dna.slice(3, -3) + '[' + stop3 + ']';
      report = [
        'Longest ORF — frame ' + o.frame + ', forward coordinates ' + o.ntStart + '–' + o.ntEnd +
          '  (' + o.dna.length + ' nt → ' + (o.protein.length - 1) + ' aa + stop)' + (plus ? '' : '  [on reverse strand]'),
        'Start codon: ' + start3 + '   Stop codon: ' + stop3,
        '',
        "5′ flank (" + pre.length + ' nt): ' + (pre || '—'),
        'ORF: ' + marked,
        'Protein: ' + o.protein,
        "3′ flank (" + post.length + ' nt): ' + (post || '—'),
        (orfs.length > 1 ? '\n(' + (orfs.length - 1) + ' other candidate ORF(s) also found.)' : '')
      ].join('\n');
    }

    // --- six-frame legend + translations ---
    var lines = ['+1/+2/+3 read the given strand starting at base 1, 2, 3.',
                 '−1/−2/−3 read the reverse-complement strand. Stops shown as *.', ''];
    [['+', fwd], ['−', rev]].forEach(function (d) {
      for (var f = 0; f < 3; f++) lines.push('Frame ' + d[0] + (f + 1) + ':  ' + (Bio.translate(d[1].slice(f)).protein || '(none)'));
    });

    return { report: report, protein: orfs.length ? orfs[0].protein : '', orf: orfs.length ? orfs[0].dna : '', frames: lines.join('\n') };
  }

  MBT.registerTool({
    id: 'reading-frames',
    name: 'ORF Finder & Reading Frames',
    category: 'Sequence Tools',
    description: "Read six frames and locate the longest complete candidate ORF.",
    inputs: [
      { name: 'seq', label: 'Sequence', control: 'textarea', rows: 6, placeholder: 'Paste a linear DNA or RNA sequence…' },
      { name: 'type', label: 'Input is', control: 'select', default: 'DNA', options: [
        { value: 'DNA', label: 'DNA' }, { value: 'RNA', label: 'RNA' }
      ] }
    ],
    outputs: [
      { name: 'report', label: 'Longest candidate ORF', type: 'text', mono: true },
      { name: 'protein', label: 'ORF protein (for chaining)', type: 'text', mono: true },
      { name: 'orf', label: 'ORF nucleotides (for chaining)', type: 'text', mono: true },
      { name: 'frames', label: 'All six frames', type: 'text', mono: true }
    ],
    compute: function (inp) { return analyse(inp.seq, inp.type === 'RNA'); },
    doc: '<p>Searches all six frames of a linear sequence under NCBI genetic code 1. Reports the longest complete candidate from ATG (AUG) to a definite in-frame stop. Nested starts within that interval are skipped. A codon that could be either a stop or a residue interrupts the candidate.</p>' +
      '<p>Coordinates are 1-based and inclusive on the supplied strand. The flanks and translation read in the candidate’s direction. Establishing a coding region or UTR requires independent biological evidence.</p>',
    code: "// scan all 6 frames for ATG…stop, keep the longest\n" +
      "for (strand of [fwd, revComp]) for (f of [0,1,2])\n" +
      "  for (i=f; i+3<=strand.length; i+=3)\n" +
      "    if (codon(i)==='AUG')\n" +
      "      for (j=i; j+3<=strand.length; j+=3)\n" +
      "        if (isStop(codon(j))) { recordORF(i, j+3); break; }\n" +
      "// report: 5'UTR | [START]…[STOP] | 3'UTR  + protein"
  });
})();
