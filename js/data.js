// ============================================
// DATA — Real Indian Constituency Demo Data
// ============================================

const CONSTITUENCIES = {
  'varanasi': {
    name: 'Varanasi',
    state: 'Uttar Pradesh',
    type: 'General',
    totalVoters: 1875294,
    prevTurnout: 62.4,
    demographics: {
      hindu: 72, muslim: 22, other: 6,
      upperCaste: 28, obc: 35, sc: 22, st: 3, minority: 12
    },
    candidates: [
      {
        id: 'var-1',
        name: 'Rajendra Verma',
        party: 'Bhartiya Janata Party',
        partyShort: 'BJP',
        type: 'incumbent',
        factors: {
          incumbency: 62,
          partyStrength: 88,
          pastWork: 75,
          personalBase: 70,
          castBase: 55,
          digitalSentiment: 68
        },
        description: 'Two-term MP with strong party backing; some anti-incumbency fatigue.'
      },
      {
        id: 'var-2',
        name: 'Priya Singh',
        party: 'Indian National Congress',
        partyShort: 'INC',
        type: 'challenger',
        factors: {
          incumbency: 0,
          partyStrength: 45,
          pastWork: 55,
          personalBase: 50,
          castBase: 60,
          digitalSentiment: 72
        },
        description: 'Former MLA with grassroots connect; rebuilding party presence.'
      },
      {
        id: 'var-3',
        name: 'Anil Yadav',
        party: 'Samajwadi Party',
        partyShort: 'SP',
        type: 'challenger',
        factors: {
          incumbency: 0,
          partyStrength: 62,
          pastWork: 48,
          personalBase: 65,
          castBase: 80,
          digitalSentiment: 55
        },
        description: 'Strong OBC base, alliance with local caste groups.'
      },
      {
        id: 'var-4',
        name: 'Dr. Neha Gupta',
        party: 'Bahujan Samaj Party',
        partyShort: 'BSP',
        type: 'challenger',
        factors: {
          incumbency: 0,
          partyStrength: 35,
          pastWork: 40,
          personalBase: 42,
          castBase: 72,
          digitalSentiment: 30
        },
        description: 'Dalit leader with dedicated community support.'
      },
      {
        id: 'var-5',
        name: 'Suresh Tiwari',
        party: 'Independent',
        partyShort: 'IND',
        type: 'independent',
        factors: {
          incumbency: 0,
          partyStrength: 10,
          pastWork: 35,
          personalBase: 55,
          castBase: 30,
          digitalSentiment: 45
        },
        description: 'Local businessman with hyper-local urban appeal.'
      }
    ]
  },
  'mumbai-north': {
    name: 'Mumbai North',
    state: 'Maharashtra',
    type: 'General',
    totalVoters: 2134567,
    prevTurnout: 53.8,
    demographics: {
      hindu: 65, muslim: 18, other: 17,
      upperCaste: 22, obc: 30, sc: 15, st: 5, minority: 28
    },
    candidates: [
      {
        id: 'mum-1',
        name: 'Vikram Deshmukh',
        party: 'Shiv Sena (UBT)',
        partyShort: 'SS(UBT)',
        type: 'incumbent',
        factors: {
          incumbency: 58,
          partyStrength: 60,
          pastWork: 72,
          personalBase: 78,
          castBase: 52,
          digitalSentiment: 65
        },
        description: 'Marathi stronghold, infrastructure development record.'
      },
      {
        id: 'mum-2',
        name: 'Arif Khan',
        party: 'Indian National Congress',
        partyShort: 'INC',
        type: 'challenger',
        factors: {
          incumbency: 0,
          partyStrength: 48,
          pastWork: 55,
          personalBase: 60,
          castBase: 65,
          digitalSentiment: 70
        },
        description: 'Minority outreach specialist with urban middle-class connect.'
      },
      {
        id: 'mum-3',
        name: 'Sanjay Patil',
        party: 'Bhartiya Janata Party',
        partyShort: 'BJP',
        type: 'challenger',
        factors: {
          incumbency: 0,
          partyStrength: 82,
          pastWork: 45,
          personalBase: 55,
          castBase: 48,
          digitalSentiment: 78
        },
        description: 'Party machine candidate with strong digital campaign.'
      },
      {
        id: 'mum-4',
        name: 'Meena Jadhav',
        party: 'Nationalist Congress Party',
        partyShort: 'NCP',
        type: 'challenger',
        factors: {
          incumbency: 0,
          partyStrength: 42,
          pastWork: 60,
          personalBase: 48,
          castBase: 55,
          digitalSentiment: 40
        },
        description: 'Experienced administrator with rural-urban bridge appeal.'
      }
    ]
  },
  'amethi': {
    name: 'Amethi',
    state: 'Uttar Pradesh',
    type: 'General',
    totalVoters: 1654321,
    prevTurnout: 58.2,
    demographics: {
      hindu: 85, muslim: 12, other: 3,
      upperCaste: 32, obc: 30, sc: 25, st: 2, minority: 11
    },
    candidates: [
      {
        id: 'ame-1',
        name: 'Smita Srivastava',
        party: 'Bhartiya Janata Party',
        partyShort: 'BJP',
        type: 'incumbent',
        factors: {
          incumbency: 55,
          partyStrength: 80,
          pastWork: 65,
          personalBase: 58,
          castBase: 50,
          digitalSentiment: 60
        },
        description: 'First-term MP, riding on party wave but weak personal connect.'
      },
      {
        id: 'ame-2',
        name: 'Rahul Mishra',
        party: 'Indian National Congress',
        partyShort: 'INC',
        type: 'challenger',
        factors: {
          incumbency: 0,
          partyStrength: 55,
          pastWork: 78,
          personalBase: 82,
          castBase: 62,
          digitalSentiment: 75
        },
        description: 'Legacy candidate with deep historical connect and development record.'
      },
      {
        id: 'ame-3',
        name: 'Ramesh Patel',
        party: 'Samajwadi Party',
        partyShort: 'SP',
        type: 'challenger',
        factors: {
          incumbency: 0,
          partyStrength: 58,
          pastWork: 42,
          personalBase: 55,
          castBase: 75,
          digitalSentiment: 45
        },
        description: 'Yadav community leader with alliance network.'
      },
      {
        id: 'ame-4',
        name: 'Kavita Devi',
        party: 'Bahujan Samaj Party',
        partyShort: 'BSP',
        type: 'challenger',
        factors: {
          incumbency: 0,
          partyStrength: 30,
          pastWork: 35,
          personalBase: 40,
          castBase: 68,
          digitalSentiment: 25
        },
        description: 'SC community representative, limited wider appeal.'
      },
      {
        id: 'ame-5',
        name: 'Ajay Kumar Singh',
        party: 'Independent',
        partyShort: 'IND',
        type: 'independent',
        factors: {
          incumbency: 0,
          partyStrength: 8,
          pastWork: 30,
          personalBase: 45,
          castBase: 35,
          digitalSentiment: 38
        },
        description: 'Former bureaucrat turned politician.'
      },
      {
        id: 'ame-6',
        name: 'Sunita Chauhan',
        party: 'Rashtriya Lok Dal',
        partyShort: 'RLD',
        type: 'challenger',
        factors: {
          incumbency: 0,
          partyStrength: 20,
          pastWork: 28,
          personalBase: 35,
          castBase: 42,
          digitalSentiment: 32
        },
        description: 'Jat community candidate, exploring new territory.'
      }
    ]
  },
  'chennai-south': {
    name: 'Chennai South',
    state: 'Tamil Nadu',
    type: 'General',
    totalVoters: 1956789,
    prevTurnout: 66.1,
    demographics: {
      hindu: 78, muslim: 8, christian: 10, other: 4,
      upperCaste: 18, obc: 55, sc: 20, st: 1, minority: 6
    },
    candidates: [
      {
        id: 'che-1',
        name: 'Thamizhselvan K.',
        party: 'Dravida Munnetra Kazhagam',
        partyShort: 'DMK',
        type: 'incumbent',
        factors: {
          incumbency: 65,
          partyStrength: 78,
          pastWork: 82,
          personalBase: 75,
          castBase: 70,
          digitalSentiment: 72
        },
        description: 'Popular incumbent with strong development record and Dravidian base.'
      },
      {
        id: 'che-2',
        name: 'Lakshmi Narayanan',
        party: 'All India Anna Dravida Munnetra',
        partyShort: 'AIADMK',
        type: 'challenger',
        factors: {
          incumbency: 0,
          partyStrength: 62,
          pastWork: 55,
          personalBase: 58,
          castBase: 60,
          digitalSentiment: 50
        },
        description: 'Party veteran, banking on AIADMK legacy votes.'
      },
      {
        id: 'che-3',
        name: 'Ravi Kumar',
        party: 'Bhartiya Janata Party',
        partyShort: 'BJP',
        type: 'challenger',
        factors: {
          incumbency: 0,
          partyStrength: 40,
          pastWork: 30,
          personalBase: 35,
          castBase: 25,
          digitalSentiment: 65
        },
        description: 'National party entry; strong digital presence but weak ground game.'
      },
      {
        id: 'che-4',
        name: 'Anbu Chezhiyan',
        party: 'Pattali Makkal Katchi',
        partyShort: 'PMK',
        type: 'challenger',
        factors: {
          incumbency: 0,
          partyStrength: 28,
          pastWork: 38,
          personalBase: 45,
          castBase: 78,
          digitalSentiment: 35
        },
        description: 'Vanniyar community leader, niche vote-bank politics.'
      }
    ]
  }
};

// Factor metadata
const FACTORS = [
  {
    id: 'incumbency',
    name: 'Incumbency Effect',
    icon: '🏛️',
    description: 'Impact of being the current holder — can be positive (track record) or negative (anti-incumbency fatigue)',
    defaultWeight: 15
  },
  {
    id: 'partyStrength',
    name: 'Party Strength',
    icon: '🏴',
    description: 'Strength of the party brand, organizational machinery, and alliance ecosystem in this constituency',
    defaultWeight: 25
  },
  {
    id: 'pastWork',
    name: 'Past Work (OSINT)',
    icon: '📊',
    description: 'Verified development record — fund utilization, infrastructure, legislative activity, verifiable through open data',
    defaultWeight: 15
  },
  {
    id: 'personalBase',
    name: 'Personal Base',
    icon: '👥',
    description: 'Direct vote-bank loyalty — previous victory margins, local influence, family legacy, personal likeability',
    defaultWeight: 20
  },
  {
    id: 'castBase',
    name: 'Caste/Religious Base',
    icon: '🏘️',
    description: 'Alignment with dominant caste/religious demographic blocks in the constituency',
    defaultWeight: 15
  },
  {
    id: 'digitalSentiment',
    name: 'Digital Sentiment',
    icon: '📱',
    description: 'Real-time public perception from social media, news coverage, local forums, and digital OSINT',
    defaultWeight: 10
  }
];

// Candidate type colors
const CANDIDATE_COLORS = [
  '#3b82f6', '#f43f5e', '#10b981', '#f59e0b',
  '#8b5cf6', '#06b6d4', '#f97316', '#ec4899'
];

// Party color mappings
const PARTY_COLORS = {
  'BJP': '#FF9933',
  'INC': '#00BFFF',
  'SP': '#FF0000',
  'BSP': '#0000FF',
  'DMK': '#E60000',
  'AIADMK': '#008000',
  'SS(UBT)': '#FF6600',
  'NCP': '#004080',
  'PMK': '#FFFF00',
  'RLD': '#2E8B57',
  'IND': '#808080'
};

// Simulated OSINT Sentiment Feed items
const SENTIMENT_FEED = [
  { candidate: 'Rajendra Verma', text: 'Infrastructure project completion lauded by residents', sentiment: 'positive' },
  { candidate: 'Priya Singh', text: 'Rally draws unexpected 10K+ crowd in rural belt', sentiment: 'positive' },
  { candidate: 'Anil Yadav', text: 'Alliance talks with local caste panchayat confirmed', sentiment: 'positive' },
  { candidate: 'Dr. Neha Gupta', text: 'Social media campaign goes viral in SC communities', sentiment: 'positive' },
  { candidate: 'Rajendra Verma', text: 'Voter complaints about unfulfilled promises trending', sentiment: 'negative' },
  { candidate: 'Suresh Tiwari', text: 'Business controversy surfaces in local media', sentiment: 'negative' },
  { candidate: 'Vikram Deshmukh', text: 'Road construction project inaugurated ahead of elections', sentiment: 'positive' },
  { candidate: 'Arif Khan', text: 'Minority community endorsement rally scheduled', sentiment: 'positive' },
  { candidate: 'Sanjay Patil', text: 'Digital ad spend 3x higher than competitors', sentiment: 'neutral' },
  { candidate: 'Thamizhselvan K.', text: 'Metro expansion project credited to sitting MP', sentiment: 'positive' },
  { candidate: 'Lakshmi Narayanan', text: 'Nostalgia campaign invoking party founder gains traction', sentiment: 'positive' },
  { candidate: 'Ravi Kumar', text: 'Hindi speech at Tamil rally draws criticism online', sentiment: 'negative' },
  { candidate: 'Rajendra Verma', text: 'PM endorsement boosts digital engagement by 45%', sentiment: 'positive' },
  { candidate: 'Priya Singh', text: 'Fact-check: past MLA term development claims verified', sentiment: 'positive' },
  { candidate: 'Anil Yadav', text: 'Booth-level workers report strong ground mobilization', sentiment: 'positive' },
  { candidate: 'Smita Srivastava', text: 'Women self-help group program receives national award', sentiment: 'positive' },
  { candidate: 'Rahul Mishra', text: 'Legacy factor resonates with older voter base', sentiment: 'positive' },
  { candidate: 'Ramesh Patel', text: 'Farmer union backs candidature in rural segments', sentiment: 'positive' },
  { candidate: 'Kavita Devi', text: 'Limited campaign visibility reported by ground observers', sentiment: 'negative' },
  { candidate: 'Meena Jadhav', text: 'Cross-party appeal in suburban housing societies noted', sentiment: 'positive' },
];

export { CONSTITUENCIES, FACTORS, CANDIDATE_COLORS, PARTY_COLORS, SENTIMENT_FEED };
