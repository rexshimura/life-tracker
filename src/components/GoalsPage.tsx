import React, { useMemo, useState } from 'react';
import { Check, Minus, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import {
  GOAL_CATEGORIES,
  type GoalCategory,
  type GoalItem,
  type GoalStep,
} from '../types';
import { soundEngine } from '../utils/soundEngine';

interface GoalsPageProps {
  goals: GoalItem[];
  onUpdateGoals: (next: GoalItem[]) => void;
}

const CATEGORY_COLORS: Record<GoalCategory, string> = {
  Life: '#29b6f6',
  'Career / School': '#ab7ef7',
  Finance: '#2ecc71',
  Gaming: '#ff7043',
  Health: '#00bcd4',
  Other: '#90a4ae',
};

function formatProgressValue(val: number, unit?: string): string {
  const num = val.toLocaleString(undefined, { maximumFractionDigits: 2 });
  if (!unit) return num;
  if (unit === '₱') return `₱${num}`;
  return `${num} ${unit}`;
}

export const GoalsPage: React.FC<GoalsPageProps> = ({ goals, onUpdateGoals }) => {
  const [filterCat, setFilterCat] = useState<'All' | GoalCategory>('All');
  const [newTitle, setNewTitle] = useState<string>('');
  const [newCategory, setNewCategory] = useState<GoalCategory>('Life');
  const [newNote, setNewNote] = useState<string>('');
  const [showAddOptions, setShowAddOptions] = useState<boolean>(false);
  const [newStatus, setNewStatus] = useState<string>('');
  const [newCurrent, setNewCurrent] = useState<string>('0');
  const [newTarget, setNewTarget] = useState<string>('');
  const [newUnit, setNewUnit] = useState<string>('');

  const [stepInputs, setStepInputs] = useState<Record<string, string>>({});

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState<string>('');
  const [editCategory, setEditCategory] = useState<GoalCategory>('Life');
  const [editNote, setEditNote] = useState<string>('');
  const [editStatus, setEditStatus] = useState<string>('');
  const [editCurrent, setEditCurrent] = useState<string>('0');
  const [editTarget, setEditTarget] = useState<string>('');
  const [editUnit, setEditUnit] = useState<string>('');

  const filteredGoals = useMemo(() => {
    const list = filterCat === 'All' ? goals : goals.filter((g) => g.category === filterCat);
    return [...list].sort((a, b) => Number(a.completed) - Number(b.completed) || a.createdAt - b.createdAt);
  }, [goals, filterCat]);

  const completedCount = goals.filter((g) => g.completed).length;
  const pct = goals.length > 0 ? Math.round((completedCount / goals.length) * 100) : 0;

  const handleAdd = () => {
    const title = newTitle.trim();
    if (!title) return;
    const targetNum = parseFloat(newTarget);
    const currentNum = parseFloat(newCurrent);

    soundEngine.playSave();
    const item: GoalItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      category: newCategory,
      note: newNote.trim() || undefined,
      statusLabel: newStatus.trim() || undefined,
      currentValue: Number.isNaN(currentNum) ? 0 : currentNum,
      targetValue: !Number.isNaN(targetNum) && targetNum > 0 ? targetNum : undefined,
      unit: newUnit.trim() || undefined,
      steps: [],
      completed: false,
      createdAt: Date.now(),
    };
    onUpdateGoals([...goals, item]);
    setNewTitle('');
    setNewNote('');
    setNewStatus('');
    setNewCurrent('0');
    setNewTarget('');
    setNewUnit('');
  };

  const handleToggle = (id: string) => {
    const target = goals.find((g) => g.id === id);
    if (target && !target.completed) {
      soundEngine.playSave();
    } else {
      soundEngine.playClick();
    }
    onUpdateGoals(
      goals.map((g) => (g.id === id ? { ...g, completed: !g.completed } : g))
    );
  };

  const handleRemove = (id: string) => {
    soundEngine.playClear();
    if (editingId === id) setEditingId(null);
    onUpdateGoals(goals.filter((g) => g.id !== id));
  };

  const startEdit = (goal: GoalItem) => {
    soundEngine.playClick();
    setEditingId(goal.id);
    setEditTitle(goal.title);
    setEditCategory(goal.category);
    setEditNote(goal.note ?? '');
    setEditStatus(goal.statusLabel ?? '');
    setEditCurrent(String(goal.currentValue ?? 0));
    setEditTarget(goal.targetValue !== undefined ? String(goal.targetValue) : '');
    setEditUnit(goal.unit ?? '');
  };

  const saveEdit = (id: string) => {
    const title = editTitle.trim();
    if (!title) return;
    const targetNum = parseFloat(editTarget);
    const currentNum = parseFloat(editCurrent);

    soundEngine.playSave();
    onUpdateGoals(
      goals.map((g) =>
        g.id === id
          ? {
              ...g,
              title,
              category: editCategory,
              note: editNote.trim() || undefined,
              statusLabel: editStatus.trim() || undefined,
              currentValue: Number.isNaN(currentNum) ? 0 : currentNum,
              targetValue: !Number.isNaN(targetNum) && targetNum > 0 ? targetNum : undefined,
              unit: editUnit.trim() || undefined,
            }
          : g
      )
    );
    setEditingId(null);
  };

  const adjustProgress = (goalId: string, delta: number) => {
    soundEngine.playClick();
    onUpdateGoals(
      goals.map((g) => {
        if (g.id !== goalId) return g;
        const cur = g.currentValue ?? 0;
        const nextVal = Math.max(0, Math.round((cur + delta) * 100) / 100);
        return { ...g, currentValue: nextVal };
      })
    );
  };

  const handleAddStep = (goalId: string) => {
    const raw = (stepInputs[goalId] ?? '').trim();
    if (!raw) return;
    soundEngine.playClick();
    const step: GoalStep = {
      id: `step-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: raw,
      done: false,
    };
    onUpdateGoals(
      goals.map((g) =>
        g.id === goalId ? { ...g, steps: [...(g.steps ?? []), step] } : g
      )
    );
    setStepInputs((prev) => ({ ...prev, [goalId]: '' }));
  };

  const handleToggleStep = (goalId: string, stepId: string) => {
    soundEngine.playClick();
    onUpdateGoals(
      goals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              steps: (g.steps ?? []).map((s) =>
                s.id === stepId ? { ...s, done: !s.done } : s
              ),
            }
          : g
      )
    );
  };

  const handleRemoveStep = (goalId: string, stepId: string) => {
    soundEngine.playClear();
    onUpdateGoals(
      goals.map((g) =>
        g.id === goalId
          ? { ...g, steps: (g.steps ?? []).filter((s) => s.id !== stepId) }
          : g
      )
    );
  };

  return (
    <>
      {/* Header + Progress Bar */}
      <section className="aero-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Target size={18} color="#2ecc71" />
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--aero-text)' }}>
                Life Goals & Reminders
              </div>
              <div style={{ fontSize: 12, color: 'var(--aero-text-muted)' }}>
                Track your rank stars, school semester, savings target, and step-by-step milestones
              </div>
            </div>
          </div>

          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--aero-text)' }}>
            {completedCount} / {goals.length} achieved ({pct}%)
          </div>
        </div>

        <div className="aero-progress-track" style={{ height: 12 }}>
          <div
            className="aero-progress-fill"
            style={{ width: `${pct}%`, backgroundColor: '#2ecc71' }}
          />
        </div>

        <div className="mood-legend">
          <button
            type="button"
            className={`mood-chip ${filterCat === 'All' ? 'selected' : ''}`}
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => {
              soundEngine.playClick();
              setFilterCat('All');
            }}
          >
            All ({goals.length})
          </button>
          {GOAL_CATEGORIES.map((cat) => {
            const count = goals.filter((g) => g.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                className={`mood-chip ${filterCat === cat ? 'selected' : ''}`}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick();
                  setFilterCat(cat);
                }}
              >
                <span className="mood-orb" style={{ width: 9, height: 9, backgroundColor: CATEGORY_COLORS[cat] }} />
                <span>{cat}</span>
                {count > 0 && <strong style={{ opacity: 0.72 }}>{count}</strong>}
              </button>
            );
          })}
        </div>
      </section>

      {/* Add Goal Bar */}
      <section className="aero-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '11px 14px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <select
            className="aero-input"
            style={{ width: 145, padding: '6px 8px', fontSize: 12, fontWeight: 600 }}
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as GoalCategory)}
          >
            {GOAL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <input
            type="text"
            className="aero-input"
            style={{ flex: 1.5, minWidth: 200, padding: '6px 8px', fontSize: 12.5 }}
            placeholder="Add a new goal (e.g. Get a new haircut, Reach Mythic)..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAdd();
              }
            }}
          />

          <input
            type="text"
            className="aero-input"
            style={{ flex: 1, minWidth: 160, padding: '6px 8px', fontSize: 12 }}
            placeholder="Reminder note (optional)..."
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAdd();
              }
            }}
          />

          <button
            type="button"
            className={`aero-btn ${showAddOptions ? 'aero-btn-primary' : ''}`}
            style={{ padding: '6px 10px', fontSize: 12 }}
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => {
              soundEngine.playClick();
              setShowAddOptions((v) => !v);
            }}
          >
            {showAddOptions ? 'Hide Counter' : '+ Counter / Target'}
          </button>

          <button
            type="button"
            className="aero-btn aero-btn-primary"
            onMouseEnter={() => soundEngine.playHover()}
            onClick={handleAdd}
          >
            <Plus size={14} /> Add Goal
          </button>
        </div>

        {showAddOptions && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <input
              type="text"
              className="aero-input"
              style={{ flex: 1.2, minWidth: 160, padding: '5px 8px', fontSize: 12 }}
              placeholder="Status label (e.g. 4th Yr • 1st Sem)"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
            />
            <input
              type="number"
              min="0"
              step="any"
              className="aero-input"
              style={{ width: 90, padding: '5px 8px', fontSize: 12 }}
              placeholder="Current"
              value={newCurrent}
              onChange={(e) => setNewCurrent(e.target.value)}
            />
            <input
              type="number"
              min="0"
              step="any"
              className="aero-input"
              style={{ width: 95, padding: '5px 8px', fontSize: 12 }}
              placeholder="Target Max"
              value={newTarget}
              onChange={(e) => setNewTarget(e.target.value)}
            />
            <input
              type="text"
              className="aero-input"
              style={{ width: 100, padding: '5px 8px', fontSize: 12 }}
              placeholder="Unit (₱ / Stars)"
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value)}
            />
          </div>
        )}
      </section>

      {/* Goals Grid */}
      <section className="aero-panel" style={{ flex: 1, overflowY: 'auto' }}>
        {filteredGoals.length === 0 ? (
          <div style={{ opacity: 0.68, fontSize: 13, padding: '32px 0', textAlign: 'center' }}>
            No goals in this category yet. Add one above!
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: 12 }}>
            {filteredGoals.map((goal) => {
              const catColor = CATEGORY_COLORS[goal.category];
              const isEditing = editingId === goal.id;
              const steps = goal.steps ?? [];
              const stepsDone = steps.filter((s) => s.done).length;
              const hasCounter = goal.targetValue !== undefined && goal.targetValue > 0;
              const counterPct = hasCounter
                ? Math.min(100, Math.round(((goal.currentValue ?? 0) / (goal.targetValue ?? 1)) * 100))
                : 0;
              const stepDelta = goal.unit === '₱' ? 100 : 1;

              if (isEditing) {
                return (
                  <div
                    key={goal.id}
                    className="note-feed-item"
                    style={{ display: 'flex', flexDirection: 'column', gap: 7, cursor: 'default' }}
                  >
                    <div style={{ display: 'flex', gap: 6 }}>
                      <select
                        className="aero-input"
                        style={{ flex: 1, padding: '4px 6px', fontSize: 12 }}
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value as GoalCategory)}
                      >
                        {GOAL_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        className="aero-input"
                        style={{ flex: 1.2, padding: '4px 6px', fontSize: 12 }}
                        placeholder="Status (e.g. 4th Yr • 1st Sem)"
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value)}
                      />
                    </div>
                    <input
                      type="text"
                      className="aero-input"
                      style={{ padding: '5px 8px', fontSize: 12.5, fontWeight: 600 }}
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                    />
                    <input
                      type="text"
                      className="aero-input"
                      style={{ padding: '5px 8px', fontSize: 12 }}
                      placeholder="Reminder note..."
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                    />
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        className="aero-input"
                        style={{ flex: 1, padding: '4px 6px', fontSize: 12 }}
                        placeholder="Current"
                        value={editCurrent}
                        onChange={(e) => setEditCurrent(e.target.value)}
                      />
                      <input
                        type="number"
                        min="0"
                        step="any"
                        className="aero-input"
                        style={{ flex: 1, padding: '4px 6px', fontSize: 12 }}
                        placeholder="Target Max"
                        value={editTarget}
                        onChange={(e) => setEditTarget(e.target.value)}
                      />
                      <input
                        type="text"
                        className="aero-input"
                        style={{ flex: 0.9, padding: '4px 6px', fontSize: 12 }}
                        placeholder="Unit (₱ / Stars)"
                        value={editUnit}
                        onChange={(e) => setEditUnit(e.target.value)}
                      />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                      <button
                        type="button"
                        className="aero-btn"
                        style={{ padding: '3px 8px', fontSize: 11.5 }}
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="aero-btn aero-btn-primary"
                        style={{ padding: '3px 9px', fontSize: 11.5 }}
                        onClick={() => saveEdit(goal.id)}
                      >
                        <Check size={12} /> Save
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={goal.id}
                  className="note-feed-item"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 9,
                    opacity: goal.completed ? 0.72 : 1,
                    cursor: 'default',
                  }}
                >
                  {/* Top Row: Category + Status Pill + Edit/Delete */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                      <span className="aero-pill" style={{ borderColor: `${catColor}66` }}>
                        <span className="mood-orb" style={{ width: 7, height: 7, backgroundColor: catColor }} />
                        <span>{goal.category}</span>
                      </span>
                      {goal.statusLabel && (
                        <span className="aero-pill">{goal.statusLabel}</span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        className="aero-btn"
                        style={{ padding: '2px 6px', fontSize: 11 }}
                        title="Edit goal & limits"
                        onMouseEnter={() => soundEngine.playHover()}
                        onClick={() => startEdit(goal)}
                      >
                        <Pencil size={11} />
                      </button>
                      <button
                        type="button"
                        className="aero-btn"
                        style={{ padding: '2px 6px', fontSize: 11 }}
                        title="Remove goal"
                        onMouseEnter={() => soundEngine.playHover()}
                        onClick={() => handleRemove(goal.id)}
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>

                  {/* Goal Title & Note */}
                  <button
                    type="button"
                    onMouseEnter={() => soundEngine.playHover()}
                    onClick={() => handleToggle(goal.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 9,
                      background: 'transparent',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      textAlign: 'left',
                      color: 'var(--aero-text)',
                      fontFamily: 'var(--aero-font)',
                    }}
                  >
                    <span
                      style={{
                        width: 18,
                        height: 18,
                        marginTop: 2,
                        borderRadius: 5,
                        border: goal.completed
                          ? '1px solid #2ecc71'
                          : `1px solid ${catColor}`,
                        background: goal.completed
                          ? 'linear-gradient(180deg, #52e38f 0%, #27ae60 100%)'
                          : 'rgba(130, 136, 146, 0.14)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#ffffff',
                        flexShrink: 0,
                      }}
                    >
                      {goal.completed && <Check size={12} strokeWidth={3} />}
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span
                        style={{
                          fontSize: 13.5,
                          fontWeight: 700,
                          textDecoration: goal.completed ? 'line-through' : 'none',
                        }}
                      >
                        {goal.title}
                      </span>
                      {goal.note && (
                        <span style={{ fontSize: 11.5, color: 'var(--aero-text-muted)' }}>
                          {goal.note}
                        </span>
                      )}
                    </div>
                  </button>

                  {/* Counter / Max Limit Progress Bar */}
                  {hasCounter && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700 }}>
                        <span>
                          {formatProgressValue(goal.currentValue ?? 0, goal.unit)} / {formatProgressValue(goal.targetValue ?? 0, goal.unit)} ({counterPct}%)
                        </span>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button
                            type="button"
                            className="aero-btn"
                            style={{ padding: '1px 6px', fontSize: 11 }}
                            title={`-${stepDelta}`}
                            onClick={() => adjustProgress(goal.id, -stepDelta)}
                          >
                            <Minus size={11} />
                          </button>
                          <button
                            type="button"
                            className="aero-btn"
                            style={{ padding: '1px 6px', fontSize: 11 }}
                            title={`+${stepDelta}`}
                            onClick={() => adjustProgress(goal.id, stepDelta)}
                          >
                            <Plus size={11} />
                          </button>
                        </div>
                      </div>
                      <div className="aero-progress-track" style={{ height: 8 }}>
                        <div
                          className="aero-progress-fill"
                          style={{ width: `${counterPct}%`, backgroundColor: catColor }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Steps Checklist */}
                  <div
                    style={{
                      borderTop: '1px solid rgba(130, 136, 146, 0.2)',
                      paddingTop: 7,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 5,
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--aero-text-muted)', display: 'flex', justifyContent: 'space-between' }}>
                      <span>Steps</span>
                      {steps.length > 0 && <span>{stepsDone}/{steps.length}</span>}
                    </div>

                    {steps.map((step) => (
                      <div
                        key={step.id}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}
                      >
                        <button
                          type="button"
                          onMouseEnter={() => soundEngine.playHover()}
                          onClick={() => handleToggleStep(goal.id, step.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            flex: 1,
                            background: 'transparent',
                            border: 'none',
                            padding: 0,
                            cursor: 'pointer',
                            textAlign: 'left',
                            color: 'var(--aero-text)',
                            fontFamily: 'var(--aero-font)',
                            fontSize: 11.5,
                            fontWeight: 500,
                          }}
                        >
                          <span
                            style={{
                              width: 14,
                              height: 14,
                              borderRadius: 3,
                              border: step.done ? '1px solid #2ecc71' : '1px solid rgba(130, 136, 146, 0.45)',
                              background: step.done ? '#2ecc71' : 'transparent',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#fff',
                              flexShrink: 0,
                            }}
                          >
                            {step.done && <Check size={10} strokeWidth={3} />}
                          </span>
                          <span style={{ textDecoration: step.done ? 'line-through' : 'none', opacity: step.done ? 0.65 : 1 }}>
                            {step.title}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="aero-btn"
                          style={{ padding: '0px 5px', fontSize: 10.5 }}
                          onClick={() => handleRemoveStep(goal.id, step.id)}
                        >
                          ×
                        </button>
                      </div>
                    ))}

                    <div style={{ display: 'flex', gap: 4, marginTop: 2 }}>
                      <input
                        type="text"
                        className="aero-input"
                        style={{ padding: '4px 7px', fontSize: 11.5 }}
                        placeholder="Add a step..."
                        value={stepInputs[goal.id] ?? ''}
                        onChange={(e) =>
                          setStepInputs((prev) => ({ ...prev, [goal.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddStep(goal.id);
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="aero-btn"
                        style={{ padding: '4px 8px', fontSize: 11.5 }}
                        onClick={() => handleAddStep(goal.id)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
};
