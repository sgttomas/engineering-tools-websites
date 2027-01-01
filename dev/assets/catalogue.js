// Approved draft entries. Keep unapproved catalogue examples under examples/.
const types = [
  'All resources',
  'Applications',
  'Components',
  'Builder tools',
  'Reference libraries',
  'Models',
  'Datasets',
];
const names = [
  'All',
  'Application',
  'Component',
  'Builder tool',
  'Reference library',
  'Model',
  'Training dataset',
];
const fields = ['Piping', 'Tool development', 'Thermodynamics', 'Structures', 'Time series', 'Other'];
const projects = [
  {
    id: 'swbpipe',
    name: 'SWBPIPE',
    by: 'sgttomas',
    kind: 1,
    field: 0,
    icon: 'pipe',
    text: 'Explore how pipe routing and support changes affect stresses, displacements and support loads.',
    website: 'https://swbpipe.dev/',
    register: 'swbpipe-manual',
    workflow: [
      'Pipe route, supports and loads',
      'Compare piping layouts',
      'Movements, support loads and stresses',
    ],
    terms: [
      'pipe stress',
      'pipe supports',
      'thermal expansion',
      'restraints',
      'support reactions',
      'piping analysis',
    ],
    detail:
      'SWBPIPE is in development. Each verification case applies to its stated revision and scope. The engineer supplies the governing criteria and judges acceptability.',
    licence: 'MIT',
    version: 'In development',
    url: 'https://github.com/sgttomas/SWBPIPE',
    links: [
      ['Open manual', 'https://swbpipe.org/'],
      ['Development Atlas', 'https://swbpipe.org/development.html'],
      ['Verification cases', 'https://swbpipe.org/cases/'],
    ],
  },
  {
    id: 'chirality-library',
    name: 'Chirality Library',
    by: 'sgttomas',
    kind: 3,
    field: 1,
    icon: 'layers',
    text: 'Use published methods, roles and tools to define an engineering project, divide the work and check the result.',
    workflow: [
      'A recurring engineering task',
      'Adapt a documented method',
      'A reusable workflow for an agent',
    ],
    terms: [
      'agent skills',
      'AI tools',
      'build a tool',
      'develop a method',
      'spreadsheets',
      'workflow design',
    ],
    detail:
      'Use this edition’s methods with an AI agent. Check individual component notices for applicable terms.',
    licence: 'MIT',
    version: 'library-v5.5.0',
    url: 'https://github.com/sgttomas/chirality-library',
    website: 'https://github.com/sgttomas/chirality-library/releases/tag/library-v5.5.0',
    links: [['Explore methods', 'https://github.com/sgttomas/chirality-library/tree/library-v5.5.0/skills']],
  },
  {
    id: 'chirality-app',
    name: 'Chirality App',
    by: 'sgttomas',
    kind: 3,
    field: 1,
    icon: 'workspace',
    text: 'Compare instructions and save a reusable method in the offline workspace or independent T3 Code frontend.',
    workflow: ['A task and one instruction to vary', 'Compare two approaches', 'A reusable method or tool'],
    terms: ['agent workflows', 'offline', 'T3 Code', 'AI agents', 'comparison'],
    licence: 'MIT',
    version: 'Source 43d2b9b',
    detail:
      'Inspect what an agent receives and revise the instructions it follows. The project is independent of T3 Tools, Inc. Consult the third-party notices for bundled material.',
    url: 'https://github.com/sgttomas/chirality-app',
    links: [
      [
        'Source revision',
        'https://github.com/sgttomas/chirality-app/tree/43d2b9b5e4f375e594c3914a5d7bf4f2aebc6cac',
      ],
    ],
  },
];
