const {
  Document, Packer, Paragraph, TextRun, AlignmentType, LevelFormat, BorderStyle,
  Header, Footer, PageNumber, HeadingLevel, convertInchesToTwip
} = require('docx');
const fs = require('fs');

const NAVY = '1A2B4A', GOLD = '8A6A30';

const children = []
  .concat(require('./c1.js'))
  .concat(require('./c2.js'))
  .concat(require('./c3.js'))
  .concat(require('./c4.js'))
  .concat(require('./c5.js'))
  .concat(require('./c6.js'));

const doc = new Document({
  creator: 'SIKNO',
  title: 'SCOPE · SIKNO — Guía funcional de pantallas e indicadores',
  description: 'Documento explicativo de negocio: qué muestra cada pantalla y cómo se calcula cada KPI.',
  styles: {
    default: {
      document: { run: { font: 'Calibri', size: 21, color: '1F1F28' }, paragraph: { spacing: { line: 264 } } },
      heading1: {
        run: { font: 'Calibri', size: 34, bold: true, color: NAVY },
        paragraph: { spacing: { before: 300, after: 200 }, border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: 'C8A165', space: 10 } } }
      },
      heading2: {
        run: { font: 'Calibri', size: 26, bold: true, color: NAVY },
        paragraph: { spacing: { before: 320, after: 130 }, keepNext: true }
      },
      heading3: {
        run: { font: 'Calibri', size: 22, bold: true, color: GOLD },
        paragraph: { spacing: { before: 260, after: 100 }, keepNext: true }
      }
    }
  },
  numbering: {
    config: [{
      reference: 'bul',
      levels: [{
        level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 360, hanging: 220 } } }
      }]
    }]
  },
  features: { updateFields: true },
  sections: [{
    properties: {
      titlePage: true,
      page: {
        size: { width: 11906, height: 16838 },
        margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 }
      }
    },
    headers: {
      first: new Header({ children: [new Paragraph({ children: [] })] }),
      default: new Header({
        children: [new Paragraph({
          alignment: AlignmentType.RIGHT,
          spacing: { after: 120 },
          border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: 'D8D5CC', space: 4 } },
          children: [new TextRun({ text: 'SCOPE · SIKNO   |   Guía funcional de pantallas e indicadores', size: 16, color: '9097A8' })]
        })]
      })
    },
    footers: {
      first: new Footer({ children: [new Paragraph({ children: [] })] }),
      default: new Footer({
        children: [new Paragraph({
          alignment: AlignmentType.RIGHT,
          children: [new TextRun({ children: ['Página ', PageNumber.CURRENT, ' de ', PageNumber.TOTAL_PAGES], size: 16, color: '9097A8' })]
        })]
      })
    },
    children
  }]
});

Packer.toBuffer(doc).then(b => {
  fs.writeFileSync(process.argv[2], b);
  console.log('OK ' + b.length + ' bytes');
});
