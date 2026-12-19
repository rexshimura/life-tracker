export interface MoodDefinition {
  id: string;
  label: string;
  color: string;
  glow: string;
  tags: string[];
}

export interface MomentDefinition {
  id: string;
  label: string;
  icon: string;
}

export interface SpendingItem {
  id: string;
  label: string;
  quantity?: number;
  unitPrice?: number;
  amount: number;
}

export type PersonConnectionStatus = 'met' | 'played' | 'lost';

export interface PersonConnection {
  id: string;
  name: string;
  nickname?: string;
  realName?: string;
  birthday?: string;
  sex?: string;
  status: PersonConnectionStatus;
  note?: string;
}

export interface DayEntry {
  /** ISO date key: YYYY-MM-DD */
  date: string;
  moodId: string | null;
  moodIds?: string[];
  tags?: string[];
  moments?: string[];
  foods?: string[];
  watched?: string[];
  people?: PersonConnection[];
  spending?: SpendingItem[];
  note: string;
  notes?: string[];
  updatedAt: number;
}

export type AeroWallpaper = 'aero-sky' | 'aqua-bubbles' | 'emerald-aurora' | 'vista-night';

export type DisplayMode = 'light' | 'default' | 'dark';

export type GridViewMode = 'week' | 'month' | 'season' | 'year';

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
}

export interface AppSettings {
  hoverSfx: boolean;
  clickSfx: boolean;
  sfxVolume: number; // 0 to 1
  displayMode: DisplayMode;
  wallpaper: AeroWallpaper;
  showGridNumbers: boolean;
  syncKey: string;
  firebaseConfig: FirebaseWebConfig | null;
}

export type SyncState = 'local-only' | 'synced' | 'syncing' | 'offline' | 'error';

export type PageTab = 'grid' | 'tasks' | 'track' | 'goals' | 'dashboard' | 'settings';

export interface TrackLogEntry {
  id: string;
  /** ISO date key: YYYY-MM-DD */
  date: string;
  amount: number;
  note?: string;
  createdAt: number;
}

export interface TrackItem {
  id: string;
  title: string;
  unit: string;
  targetTotal: number;
  dailyTarget: number;
  expectedDays?: number;
  /** ISO date key: YYYY-MM-DD */
  startDate?: string;
  weekdaysOnly?: boolean;
  note?: string;
  logs: TrackLogEntry[];
  createdAt: number;
}

export const DEFAULT_TRACKERS: TrackItem[] = [
  {
    id: 'track-ojt-hours',
    title: 'OJT Hours',
    unit: 'hrs',
    targetTotal: 500,
    dailyTarget: 8,
    expectedDays: 63,
    startDate: '',
    weekdaysOnly: true,
    note: 'Required OJT hours — update target, hours/day, expected days, and start date anytime.',
    logs: [],
    createdAt: 1,
  },
];

export type GoalCategory = 'Life' | 'Career / School' | 'Finance' | 'Gaming' | 'Health' | 'Other';

export interface GoalStep {
  id: string;
  title: string;
  done: boolean;
}

export interface GoalItem {
  id: string;
  title: string;
  category: GoalCategory;
  note?: string;
  statusLabel?: string;
  currentValue?: number;
  targetValue?: number;
  unit?: string;
  steps?: GoalStep[];
  completed: boolean;
  createdAt: number;
}

export const GOAL_CATEGORIES: GoalCategory[] = [
  'Life',
  'Career / School',
  'Finance',
  'Gaming',
  'Health',
  'Other',
];

export const DEFAULT_GOALS: GoalItem[] = [
  {
    id: 'goal-ml-rank',
    title: 'Reach higher rank on Mobile Legends',
    category: 'Gaming',
    note: 'Stay consistent and focus on main heroes',
    statusLabel: 'Current Rank',
    currentValue: 0,
    targetValue: 50,
    unit: 'Stars',
    steps: [
      { id: 's-ml-1', title: 'Master 2–3 core heroes', done: false },
      { id: 's-ml-2', title: 'Climb consistently with duo/squad', done: false },
      { id: 's-ml-3', title: 'Reach target rank', done: false },
    ],
    completed: false,
    createdAt: 1,
  },
  {
    id: 'goal-ojt',
    title: 'Get accepted on my application for OJT',
    category: 'Career / School',
    note: 'Prepare resume, portfolio, and follow up on applications',
    statusLabel: 'Status: Applying',
    currentValue: 0,
    targetValue: 5,
    unit: 'Apps',
    steps: [
      { id: 's-ojt-1', title: 'Polish resume & portfolio', done: false },
      { id: 's-ojt-2', title: 'Submit OJT applications', done: false },
      { id: 's-ojt-3', title: 'Complete interviews & get accepted', done: false },
    ],
    completed: false,
    createdAt: 2,
  },
  {
    id: 'goal-graduate',
    title: 'Graduate',
    category: 'Career / School',
    note: 'Finish capstone defense and all remaining subjects',
    statusLabel: '4th Year • 1st Sem',
    currentValue: 7,
    targetValue: 8,
    unit: 'Semesters',
    steps: [
      { id: 's-grad-1', title: 'Pass Capstone Defense', done: false },
      { id: 's-grad-2', title: 'Finish all remaining subjects', done: false },
      { id: 's-grad-3', title: 'Complete OJT & clearance', done: false },
    ],
    completed: false,
    createdAt: 3,
  },
  {
    id: 'goal-earn-money',
    title: 'Earn money',
    category: 'Finance',
    note: 'Track spending and build savings',
    statusLabel: 'Savings',
    currentValue: 0,
    targetValue: 10000,
    unit: '₱',
    steps: [
      { id: 's-fin-1', title: 'Track daily spending consistently', done: false },
      { id: 's-fin-2', title: 'Set aside savings regularly', done: false },
      { id: 's-fin-3', title: 'Hit savings target', done: false },
    ],
    completed: false,
    createdAt: 4,
  },
];

export interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
  kind: 'task' | 'goal';
  scope: 'today' | 'week';
  dateKey: string;
  createdAt: number;
}

export const DEFAULT_MOODS: MoodDefinition[] = [
  {
    id: 'angry',
    label: 'Angry',
    color: '#e53935',
    glow: 'rgba(229, 57, 53, 0.55)',
    tags: ['Angry', 'Furious', 'Frustrated', 'Irritated', 'Resentful', 'Hurt', 'Panicked', 'Explosive'],
  },
  {
    id: 'stressed',
    label: 'Stressed',
    color: '#fb8c00',
    glow: 'rgba(251, 140, 0, 0.55)',
    tags: ['Stressed', 'Anxious', 'Pressured', 'Impatient', 'Annoyed', 'Restless', 'Nervous', 'Tense'],
  },
  {
    id: 'okay',
    label: 'Okay',
    color: '#fbc02d',
    glow: 'rgba(251, 192, 45, 0.55)',
    tags: ['Okay', 'Confused', 'Indecisive', 'Unsure', 'Curious', 'Distracted', 'Mixed', 'Meh'],
  },
  {
    id: 'great',
    label: 'Great',
    color: '#2ecc71',
    glow: 'rgba(46, 204, 113, 0.55)',
    tags: ['Joyful', 'Excited', 'Proud', 'Grateful', 'Inspired', 'Loved', 'Euphoric', 'Accomplished'],
  },
  {
    id: 'good',
    label: 'Good',
    color: '#00bcd4',
    glow: 'rgba(0, 188, 212, 0.55)',
    tags: ['Calm', 'Peaceful', 'Content', 'Hopeful', 'Relaxed', 'Refreshed', 'Focused', 'Relieved'],
  },
  {
    id: 'sad',
    label: 'Sad',
    color: '#2196f3',
    glow: 'rgba(33, 150, 243, 0.55)',
    tags: ['Sad', 'Lonely', 'Disappointed', 'Heartbroken', 'Down', 'Tearful', 'Vulnerable', 'Missing Someone'],
  },
  {
    id: 'reflective',
    label: 'Reflective',
    color: '#3f51b5',
    glow: 'rgba(63, 81, 181, 0.55)',
    tags: ['Melancholic', 'Missed Opportunity', 'Regretful', 'Nostalgic', 'Bittersweet', 'Pensive', 'Yearning', 'Heavy'],
  },
  {
    id: 'tired',
    label: 'Tired',
    color: '#9c27b0',
    glow: 'rgba(156, 39, 176, 0.55)',
    tags: ['Exhausted', 'Drained', 'Burned Out', 'Sleepy', 'Overwhelmed', 'Unmotivated', 'Weary', 'Low Energy'],
  },
  {
    id: 'numb',
    label: 'Numb',
    color: '#78909c',
    glow: 'rgba(120, 144, 156, 0.55)',
    tags: ['Numb', 'Bored', 'Empty', 'Neutral', 'Detached', 'Indifferent', 'Quiet', 'Foggy'],
  },
];

export const DEFAULT_MOMENTS: MomentDefinition[] = [
  { id: 'travel', label: 'Travel', icon: '✈️' },
  { id: 'explore', label: 'Explore', icon: '🧭' },
  { id: 'friends', label: 'With Friends', icon: '👥' },
  { id: 'family', label: 'Family', icon: '🏠' },
  { id: 'outdoors', label: 'Outdoors', icon: '🌿' },
  { id: 'celebration', label: 'Celebration', icon: '🎉' },
  { id: 'milestone', label: 'Milestone', icon: '🏆' },
  { id: 'hangout', label: 'Food / Hangout', icon: '🍽️' },
  { id: 'karaoke', label: 'Karaoke', icon: '🎤' },
  { id: 'school', label: 'School', icon: '🎓' },
  { id: 'exam', label: 'Exam', icon: '📝' },
  { id: 'capstone', label: 'Capstone Defense', icon: '🛡️' },
  { id: 'left-behind', label: 'Left an Item Behind', icon: '🎒' },
  { id: 'eating-alone', label: 'Eating Food Alone', icon: '🍜' },
  { id: 'birthday', label: 'Birthday', icon: '🎂' },
  { id: 'date', label: 'Date', icon: '💛' },
  { id: 'meeting', label: 'Meeting', icon: '💼' },
  { id: 'event', label: 'Event', icon: '🎪' },
  { id: 'valentines', label: "Valentine's", icon: '💘' },
  { id: 'holiday', label: 'Holiday', icon: '🎄' },
  { id: 'movie', label: 'Movie / Show', icon: '🎬' },
  { id: 'gaming', label: 'Gaming', icon: '🎮' },
];

export const DEFAULT_SETTINGS: AppSettings = {
  hoverSfx: true,
  clickSfx: true,
  sfxVolume: 0.45,
  displayMode: 'default',
  wallpaper: 'aero-sky',
  showGridNumbers: true,
  syncKey: 'my-life-tracker',
  firebaseConfig: null,
};
