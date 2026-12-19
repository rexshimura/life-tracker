import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Save,
  Trash2,
  Calendar,
  Plus,
  Pencil,
  Check,
  UserPlus,
  Gamepad2,
  UserMinus,
  Utensils,
  Tv,
} from 'lucide-react';
import {
  DEFAULT_MOMENTS,
  type DayEntry,
  type DisplayMode,
  type MoodDefinition,
  type PersonConnection,
  type PersonConnectionStatus,
  type SpendingItem,
} from '../types';
import { formatReadableDate } from '../utils/dateUtils';
import { getEntryMoodIds } from '../utils/moodUtils';
import { soundEngine } from '../utils/soundEngine';
import { MoodIcon } from './MoodIcon';

const MAX_EMOTION_TAGS = 5;

const DEFAULT_TX_SUGGESTIONS = [
  'Transport Fee',
  'Transport Fee (Jeepney)',
  'Transport Fee (Tricycle / Bus / Train)',
  'Purchase from a Store',
  'E-Payment',
  'Food / Meal',
  'Coffee / Drinks',
  'Groceries',
  'School / Print',
  'Karaoke / Hangout',
  'Bills / Load',
];

const DEFAULT_FOOD_SUGGESTIONS = [
  'Chicken Burger',
  'Pandesal',
  'Rice & Viand',
  'Fried Chicken',
  'Noodles / Ramen',
  'Siomai',
  'Silog Meal',
  'Jollibee',
  'McDo',
  'Pizza',
  'Sandwich',
  'Coffee',
  'Milk Tea',
  'Water / Soda',
];

const DEFAULT_WATCH_SUGGESTIONS = [
  'Anime',
  'Movie',
  'YouTube',
  'Series / K-Drama',
  'Documentary',
  'Livestream',
  'Short Reels / TikTok',
];

const getInitialNotes = (e?: DayEntry): string[] => {
  if (e?.notes && e.notes.length > 0) return e.notes;
  if (e?.note && e.note.trim().length > 0) return [e.note];
  return [''];
};

interface DayEditorModalProps {
  dateKey: string;
  entry?: DayEntry;
  entries: Record<string, DayEntry>;
  moods: MoodDefinition[];
  displayMode: DisplayMode;
  onSave: (entry: DayEntry) => void;
  onClear: (dateKey: string) => void;
  onClose: () => void;
}

export const DayEditorModal: React.FC<DayEditorModalProps> = ({
  dateKey,
  entry,
  entries,
  moods,
  displayMode: _displayMode,
  onSave,
  onClear,
  onClose,
}) => {
  const [selectedMoodIds, setSelectedMoodIds] = useState<string[]>(() => getEntryMoodIds(entry));
  const [selectedTags, setSelectedTags] = useState<string[]>(entry?.tags ?? []);
  const [selectedMoments, setSelectedMoments] = useState<string[]>(entry?.moments ?? []);
  const [customMomentInput, setCustomMomentInput] = useState<string>('');
  const [foods, setFoods] = useState<string[]>(entry?.foods ?? []);
  const [foodInput, setFoodInput] = useState<string>('');
  const [watched, setWatched] = useState<string[]>(entry?.watched ?? []);
  const [watchInput, setWatchInput] = useState<string>('');
  const [spending, setSpending] = useState<SpendingItem[]>(entry?.spending ?? []);
  const [txLabel, setTxLabel] = useState<string>('');
  const [txQty, setTxQty] = useState<string>('1');
  const [txPrice, setTxPrice] = useState<string>('');
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [editTxLabel, setEditTxLabel] = useState<string>('');
  const [editTxQty, setEditTxQty] = useState<string>('1');
  const [editTxPrice, setEditTxPrice] = useState<string>('');
  const priceInputRef = useRef<HTMLInputElement | null>(null);
  const [notes, setNotes] = useState<string[]>(() => getInitialNotes(entry));
  const [people, setPeople] = useState<PersonConnection[]>(entry?.people ?? []);
  const [personStatus, setPersonStatus] = useState<PersonConnectionStatus>('played');
  const [editingPersonId, setEditingPersonId] = useState<string | null>(null);
  const [regNickname, setRegNickname] = useState<string>('');
  const [regRealName, setRegRealName] = useState<string>('');
  const [regBirthday, setRegBirthday] = useState<string>('');
  const [regSex, setRegSex] = useState<string>('');
  const [regNote, setRegNote] = useState<string>('');
  const [regStatus, setRegStatus] = useState<PersonConnectionStatus>('met');
  const [tagsModalOpen, setTagsModalOpen] = useState<boolean>(false);
  const [notesModalOpen, setNotesModalOpen] = useState<boolean>(false);
  const [spendingModalOpen, setSpendingModalOpen] = useState<boolean>(false);
  const [momentsModalOpen, setMomentsModalOpen] = useState<boolean>(false);
  const [connectionsModalOpen, setConnectionsModalOpen] = useState<boolean>(false);
  const [foodModalOpen, setFoodModalOpen] = useState<boolean>(false);
  const [watchModalOpen, setWatchModalOpen] = useState<boolean>(false);
  const [selectPersonSearch, setSelectPersonSearch] = useState<string>('');

  const allTxSuggestions = useMemo(() => {
    const seen = new Set<string>(DEFAULT_TX_SUGGESTIONS);
    Object.values(entries).forEach((e) => {
      e.spending?.forEach((s) => {
        if (s.label.trim()) seen.add(s.label.trim());
      });
    });
    return Array.from(seen);
  }, [entries]);

  const allFoodSuggestions = useMemo(() => {
    const seen = new Set<string>(DEFAULT_FOOD_SUGGESTIONS);
    Object.values(entries).forEach((e) => {
      e.foods?.forEach((f) => {
        if (f.trim()) seen.add(f.trim());
      });
    });
    return Array.from(seen);
  }, [entries]);

  const filteredFoodSuggestions = useMemo(() => {
    const q = foodInput.trim().toLowerCase();
    if (!q) return allFoodSuggestions;
    return allFoodSuggestions.filter((item) => item.toLowerCase().includes(q));
  }, [foodInput, allFoodSuggestions]);

  const handleAddFood = (raw?: string) => {
    const clean = (raw ?? foodInput).trim();
    if (!clean) return;
    if (!foods.some((f) => f.toLowerCase() === clean.toLowerCase())) {
      soundEngine.playClick();
      setFoods((prev) => [...prev, clean]);
    }
    setFoodInput('');
  };

  const handleRemoveFood = (food: string) => {
    soundEngine.playClick();
    setFoods((prev) => prev.filter((f) => f !== food));
  };

  const allWatchSuggestions = useMemo(() => {
    const seen = new Set<string>(DEFAULT_WATCH_SUGGESTIONS);
    Object.values(entries).forEach((e) => {
      e.watched?.forEach((w) => {
        if (w.trim()) seen.add(w.trim());
      });
    });
    return Array.from(seen);
  }, [entries]);

  const filteredWatchSuggestions = useMemo(() => {
    const q = watchInput.trim().toLowerCase();
    if (!q) return allWatchSuggestions;
    return allWatchSuggestions.filter((item) => item.toLowerCase().includes(q));
  }, [watchInput, allWatchSuggestions]);

  const handleAddWatch = (raw?: string) => {
    const clean = (raw ?? watchInput).trim();
    if (!clean) return;
    if (!watched.some((w) => w.toLowerCase() === clean.toLowerCase())) {
      soundEngine.playClick();
      setWatched((prev) => [...prev, clean]);
    }
    setWatchInput('');
  };

  const handleRemoveWatch = (item: string) => {
    soundEngine.playClick();
    setWatched((prev) => prev.filter((w) => w !== item));
  };

  const handleAddNote = () => {
    soundEngine.playClick();
    setNotes((prev) => [...prev, '']);
  };

  const handleUpdateNote = (idx: number, value: string) => {
    setNotes((prev) => prev.map((n, i) => (i === idx ? value : n)));
  };

  const handleRemoveNote = (idx: number) => {
    soundEngine.playClick();
    setNotes((prev) => (prev.length <= 1 ? [''] : prev.filter((_, i) => i !== idx)));
  };

  const knownPeopleMap = useMemo(() => {
    const map = new Map<string, PersonConnection>();
    const sorted = Object.values(entries).sort((a, b) => a.date.localeCompare(b.date));
    sorted.forEach((e) => {
      e.people?.forEach((p) => {
        const key = (p.nickname || p.name || '').trim().toLowerCase();
        if (!key) return;
        const prev = map.get(key);
        map.set(key, {
          ...prev,
          ...p,
          nickname: p.nickname ?? prev?.nickname,
          realName: p.realName ?? prev?.realName,
          birthday: p.birthday ?? prev?.birthday,
          sex: p.sex ?? prev?.sex,
        });
      });
    });
    return map;
  }, [entries]);

  const allPeopleSuggestions = useMemo(() => {
    return Array.from(knownPeopleMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [knownPeopleMap]);

  const filteredPeopleSuggestions = useMemo(() => {
    const q = selectPersonSearch.trim().toLowerCase();
    if (!q) return allPeopleSuggestions;
    return allPeopleSuggestions.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.realName?.toLowerCase().includes(q) ?? false) ||
        (p.nickname?.toLowerCase().includes(q) ?? false)
    );
  }, [selectPersonSearch, allPeopleSuggestions]);

  const resetRegisterForm = () => {
    setEditingPersonId(null);
    setRegNickname('');
    setRegRealName('');
    setRegBirthday('');
    setRegSex('');
    setRegNote('');
    setRegStatus('met');
  };

  const openRegisterPersonModal = (prefillName?: string, existing?: PersonConnection) => {
    soundEngine.playClick();
    if (existing) {
      setEditingPersonId(existing.id);
      setRegNickname(existing.nickname ?? existing.name ?? '');
      setRegRealName(existing.realName ?? '');
      setRegBirthday(existing.birthday ?? '');
      setRegSex(existing.sex ?? '');
      setRegNote(existing.note ?? '');
      setRegStatus(existing.status);
    } else {
      setEditingPersonId(null);
      setRegNickname(prefillName?.trim() ?? '');
      setRegRealName('');
      setRegBirthday('');
      setRegSex('');
      setRegNote('');
      setRegStatus(personStatus);
    }
    setConnectionsModalOpen(true);
  };

  const handleSaveRegisteredPerson = () => {
    const nick = regNickname.trim();
    const real = regRealName.trim();
    const displayName = nick || real;
    if (!displayName) return;

    soundEngine.playSave();
    if (editingPersonId) {
      setPeople((prev) =>
        prev.map((p) =>
          p.id === editingPersonId
            ? {
                ...p,
                name: displayName,
                nickname: nick || undefined,
                realName: real || undefined,
                birthday: regBirthday.trim() || undefined,
                sex: regSex.trim() || undefined,
                note: regNote.trim() || undefined,
                status: regStatus,
              }
            : p
        )
      );
    } else {
      setPeople((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: displayName,
          nickname: nick || undefined,
          realName: real || undefined,
          birthday: regBirthday.trim() || undefined,
          sex: regSex.trim() || undefined,
          note: regNote.trim() || undefined,
          status: regStatus,
        },
      ]);
    }
    resetRegisterForm();
  };

  const handleQuickAddKnownPerson = (known: PersonConnection) => {
    soundEngine.playClick();
    setPeople((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: known.nickname || known.name,
        nickname: known.nickname,
        realName: known.realName,
        birthday: known.birthday,
        sex: known.sex,
        status: personStatus,
      },
    ]);
  };

  const handleRemovePerson = (id: string) => {
    soundEngine.playClear();
    setPeople((prev) => prev.filter((p) => p.id !== id));
  };

  const handleChangePersonStatus = (id: string, nextStatus: PersonConnectionStatus) => {
    soundEngine.playClick();
    setPeople((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: nextStatus } : p))
    );
  };

  useEffect(() => {
    setSelectedMoodIds(getEntryMoodIds(entry));
    setSelectedTags((entry?.tags ?? []).slice(0, MAX_EMOTION_TAGS));
    setSelectedMoments(entry?.moments ?? []);
    setCustomMomentInput('');
    setFoods(entry?.foods ?? []);
    setFoodInput('');
    setWatched(entry?.watched ?? []);
    setWatchInput('');
    setPeople(entry?.people ?? []);
    resetRegisterForm();
    setTagsModalOpen(false);
    setNotesModalOpen(false);
    setSpendingModalOpen(false);
    setMomentsModalOpen(false);
    setConnectionsModalOpen(false);
    setFoodModalOpen(false);
    setWatchModalOpen(false);
    setSelectPersonSearch('');
    setSpending(entry?.spending ?? []);
    setTxLabel('');
    setTxQty('1');
    setTxPrice('');
    setEditingTxId(null);
    setNotes(getInitialNotes(entry));
  }, [dateKey, entry]);

  const toggleMood = (moodId: string) => {
    soundEngine.playClick();
    setSelectedMoodIds((prev) => {
      const removing = prev.includes(moodId);
      const next = removing ? prev.filter((id) => id !== moodId) : [...prev, moodId];
      if (removing) {
        const remainingTags = new Set(
          moods
            .filter((m) => next.includes(m.id))
            .flatMap((m) => m.tags)
        );
        setSelectedTags((tagsPrev) => tagsPrev.filter((t) => remainingTags.has(t)));
      }
      return next;
    });
  };

  const toggleTag = (tag: string, ownerMoodId: string) => {
    const exists = selectedTags.includes(tag);
    if (!exists && selectedTags.length >= MAX_EMOTION_TAGS) {
      return;
    }
    soundEngine.playClick();
    setSelectedTags((prev) =>
      exists ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
    if (!exists && selectedMoodIds.length === 0) {
      setSelectedMoodIds([ownerMoodId]);
    }
  };

  const toggleMoment = (momentId: string) => {
    soundEngine.playClick();
    setSelectedMoments((prev) =>
      prev.includes(momentId) ? prev.filter((m) => m !== momentId) : [...prev, momentId]
    );
  };

  const handleAddCustomMoment = () => {
    const clean = customMomentInput.trim();
    if (!clean) return;
    // Match preset if user typed a preset label
    const preset = DEFAULT_MOMENTS.find(
      (m) => m.label.toLowerCase() === clean.toLowerCase() || m.id === clean.toLowerCase()
    );
    const val = preset ? preset.id : clean;
    if (!selectedMoments.some((m) => m.toLowerCase() === val.toLowerCase())) {
      soundEngine.playClick();
      setSelectedMoments((prev) => [...prev, val]);
    }
    setCustomMomentInput('');
  };

  const handleAddSpending = () => {
    const unitPriceNum = parseFloat(txPrice);
    const qtyNum = Math.max(1, parseInt(txQty, 10) || 1);
    const labelClean = txLabel.trim();
    if (!labelClean || Number.isNaN(unitPriceNum) || unitPriceNum <= 0) return;

    const totalAmount = Math.round(qtyNum * unitPriceNum * 100) / 100;
    soundEngine.playClick();
    setSpending((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        label: labelClean,
        quantity: qtyNum,
        unitPrice: Math.round(unitPriceNum * 100) / 100,
        amount: totalAmount,
      },
    ]);
    setTxLabel('');
    setTxQty('1');
    setTxPrice('');
  };

  const handleRemoveSpending = (id: string) => {
    soundEngine.playClear();
    if (editingTxId === id) setEditingTxId(null);
    setSpending((prev) => prev.filter((item) => item.id !== id));
  };

  const startEditSpending = (item: SpendingItem) => {
    soundEngine.playClick();
    setEditingTxId(item.id);
    setEditTxLabel(item.label);
    setEditTxQty(String(item.quantity ?? 1));
    setEditTxPrice(String(item.unitPrice ?? item.amount));
  };

  const saveEditSpending = (id: string) => {
    const unitPriceNum = parseFloat(editTxPrice);
    const qtyNum = Math.max(1, parseInt(editTxQty, 10) || 1);
    const labelClean = editTxLabel.trim();
    if (!labelClean || Number.isNaN(unitPriceNum) || unitPriceNum <= 0) return;

    const totalAmount = Math.round(qtyNum * unitPriceNum * 100) / 100;
    soundEngine.playSave();
    setSpending((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              label: labelClean,
              quantity: qtyNum,
              unitPrice: Math.round(unitPriceNum * 100) / 100,
              amount: totalAmount,
            }
          : item
      )
    );
    setEditingTxId(null);
  };

  const dayTotalSpent = spending.reduce((sum, item) => sum + item.amount, 0);

  const handleSave = () => {
    const cleanNotes = notes.map((n) => n.trim()).filter((n) => n.length > 0);
    if (
      selectedMoodIds.length === 0 &&
      selectedTags.length === 0 &&
      selectedMoments.length === 0 &&
      foods.length === 0 &&
      watched.length === 0 &&
      people.length === 0 &&
      spending.length === 0 &&
      cleanNotes.length === 0
    ) {
      soundEngine.playClear();
      onClear(dateKey);
      onClose();
      return;
    }
    soundEngine.playSave();
    onSave({
      date: dateKey,
      moodId: selectedMoodIds[0] ?? null,
      moodIds: selectedMoodIds,
      tags: selectedTags.slice(0, MAX_EMOTION_TAGS),
      moments: selectedMoments,
      foods,
      watched,
      people,
      spending,
      note: cleanNotes.join('\n\n'),
      notes: cleanNotes,
      updatedAt: Date.now(),
    });
    onClose();
  };

  // Only show specific emotion tags for the selected General Feeling Colors
  const selectedMoodGroups = moods.filter((m) => selectedMoodIds.includes(m.id));

  // Lookup mood for a tag
  const findMoodForTag = (tag: string) => moods.find((m) => m.tags.includes(tag));

  const allMomentChoices = useMemo(() => {
    const presetIds = new Set(DEFAULT_MOMENTS.map((m) => m.id));
    const customSet = new Set<string>();
    Object.values(entries).forEach((e) => {
      e.moments?.forEach((mId) => {
        if (!presetIds.has(mId)) customSet.add(mId);
      });
    });
    selectedMoments.forEach((mId) => {
      if (!presetIds.has(mId)) customSet.add(mId);
    });

    const base = DEFAULT_MOMENTS.map((m) => ({
      id: m.id,
      icon: m.icon,
      label: m.label,
      isCustom: false,
    }));

    const custom = Array.from(customSet).map((cm) => ({
      id: cm,
      icon: '★',
      label: cm,
      isCustom: true,
    }));

    return [...base, ...custom];
  }, [entries, selectedMoments]);

  return (
    <div
      className="aero-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          soundEngine.playClick();
          onClose();
        }
      }}
    >
      <div className="aero-modal" style={{ maxWidth: 960 }}>
        <div className="aero-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14 }}>
            <Calendar size={16} color="#0e63b0" />
            <span>{formatReadableDate(dateKey)}</span>
          </div>
          <button
            type="button"
            className="aero-win-btn close"
            style={{ width: 28, height: 22 }}
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
          >
            <X size={13} />
          </button>
        </div>

        <div
          className="aero-modal-body"
          style={{ minHeight: '64vh', maxHeight: '90vh', overflowY: 'auto', justifyContent: 'space-between' }}
        >
          <div className="aero-modal-two-col">
            {/* LEFT COLUMN: All Preview */}
            <div className="aero-modal-col">
              <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--aero-text)' }}>
                Day Preview
              </div>

              {(() => {
                const nonEmptyNotes = notes.map((n) => n.trim()).filter((n) => n.length > 0);
                const hasPreview =
                  selectedTags.length > 0 ||
                  nonEmptyNotes.length > 0 ||
                  spending.length > 0 ||
                  selectedMoments.length > 0 ||
                  people.length > 0 ||
                  foods.length > 0 ||
                  watched.length > 0;

                if (!hasPreview) {
                  return (
                    <div
                      style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textAlign: 'center',
                        padding: '28px 14px',
                        fontSize: 12,
                        opacity: 0.65,
                        color: 'var(--aero-text)',
                        border: '1px dashed rgba(128, 134, 145, 0.3)',
                        borderRadius: 10,
                      }}
                    >
                      Nothing logged yet. Use the buttons on the right to add notes, spending, moments, connections, food, or what you watched.
                    </div>
                  );
                }

                return (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12,
                      maxHeight: '56vh',
                      overflowY: 'auto',
                      paddingRight: 4,
                    }}
                  >
                    {/* Notes — spacious journal cards at the top */}
                    {nonEmptyNotes.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: 11.5, fontWeight: 700, opacity: 0.8, color: 'var(--aero-text)' }}>
                            Notes ({nonEmptyNotes.length})
                          </span>
                          <button
                            type="button"
                            className="aero-btn"
                            style={{ padding: '2px 8px', fontSize: 10.5 }}
                            onClick={() => {
                              soundEngine.playClick();
                              setNotesModalOpen(true);
                            }}
                          >
                            Edit
                          </button>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                          {nonEmptyNotes.map((n, idx) => (
                            <div
                              key={idx}
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 4,
                                padding: '10px 12px',
                                borderRadius: 9,
                                border: '1px solid rgba(128, 134, 145, 0.22)',
                                borderLeft: '3px solid #29b6f6',
                                background: 'rgba(128, 134, 145, 0.08)',
                                cursor: 'pointer',
                                whiteSpace: 'pre-wrap',
                                lineHeight: 1.55,
                                fontSize: 12.5,
                                color: 'var(--aero-text)',
                              }}
                              title="Click to edit notes"
                              onClick={() => {
                                soundEngine.playClick();
                                setNotesModalOpen(true);
                              }}
                            >
                              {nonEmptyNotes.length > 1 && (
                                <span style={{ fontSize: 10, fontWeight: 700, opacity: 0.65, letterSpacing: 0.2 }}>
                                  Note #{idx + 1}
                                </span>
                              )}
                              <span>{n}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Specific Emotions */}
                    {selectedTags.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <span style={{ fontSize: 11.5, fontWeight: 700, opacity: 0.8, color: 'var(--aero-text)' }}>
                          Specific Emotions ({selectedTags.length}/{MAX_EMOTION_TAGS})
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                          {selectedTags.map((tag) => {
                            const owner = findMoodForTag(tag);
                            return (
                              <button
                                key={tag}
                                type="button"
                                className="mood-chip selected"
                                style={{ padding: '3px 8px', fontSize: 11.5 }}
                                title="Click to remove"
                                onMouseEnter={() => soundEngine.playHover()}
                                onClick={() => toggleTag(tag, owner?.id ?? moods[0].id)}
                              >
                                <MoodIcon mood={owner} size={13} />
                                <span>{tag}</span>
                                <span style={{ opacity: 0.7 }}>×</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Money Spent — compact receipt card */}
                    {spending.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: 11.5, fontWeight: 700, opacity: 0.8, color: 'var(--aero-text)' }}>
                            Money Spent ·{' '}
                            <span style={{ color: '#2ecc71' }}>
                              ₱{dayTotalSpent.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                            </span>
                          </span>
                          <button
                            type="button"
                            className="aero-btn"
                            style={{ padding: '2px 8px', fontSize: 10.5 }}
                            onClick={() => {
                              soundEngine.playClick();
                              setSpendingModalOpen(true);
                            }}
                          >
                            Edit
                          </button>
                        </div>
                        <div
                          style={{
                            borderRadius: 9,
                            border: '1px solid rgba(128, 134, 145, 0.22)',
                            background: 'rgba(128, 134, 145, 0.06)',
                            overflow: 'hidden',
                            cursor: 'pointer',
                          }}
                          title="Click to edit spending"
                          onClick={() => {
                            soundEngine.playClick();
                            setSpendingModalOpen(true);
                          }}
                        >
                          {spending.map((item, idx) => {
                            const qty = item.quantity ?? 1;
                            return (
                              <div
                                key={item.id}
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  padding: '5px 10px',
                                  fontSize: 11.5,
                                  color: 'var(--aero-text)',
                                  borderTop: idx > 0 ? '1px solid rgba(128, 134, 145, 0.16)' : 'none',
                                }}
                              >
                                <span style={{ fontWeight: 500 }}>
                                  {item.label}
                                  {qty > 1 && (
                                    <span style={{ opacity: 0.65, marginLeft: 5 }}>×{qty}</span>
                                  )}
                                </span>
                                <span style={{ fontWeight: 700 }}>
                                  ₱{item.amount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Moments */}
                    {selectedMoments.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <span style={{ fontSize: 11.5, fontWeight: 700, opacity: 0.8, color: 'var(--aero-text)' }}>
                          Moments
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                          {selectedMoments.map((mId) => {
                            const mom = DEFAULT_MOMENTS.find((m) => m.id === mId);
                            return (
                              <button
                                key={mId}
                                type="button"
                                className="mood-chip selected"
                                style={{ padding: '3px 8px', fontSize: 11.5 }}
                                title="Click to remove"
                                onMouseEnter={() => soundEngine.playHover()}
                                onClick={() => toggleMoment(mId)}
                              >
                                <span>{mom ? mom.icon : '★'}</span>
                                <span>{mom ? mom.label : mId}</span>
                                <span style={{ opacity: 0.7 }}>×</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Connections */}
                    {people.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <span style={{ fontSize: 11.5, fontWeight: 700, opacity: 0.8, color: 'var(--aero-text)' }}>
                          Connections
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                          {people.map((person) => (
                            <button
                              key={person.id}
                              type="button"
                              className="mood-chip selected"
                              style={{ padding: '3px 8px', fontSize: 11.5 }}
                              title="Click to edit connections"
                              onMouseEnter={() => soundEngine.playHover()}
                              onClick={() => {
                                soundEngine.playClick();
                                setConnectionsModalOpen(true);
                              }}
                            >
                              <span className={`person-badge ${person.status}`} style={{ padding: '0 4px', fontSize: 9.5 }}>
                                {person.status === 'met' ? 'Met' : person.status === 'played' ? 'Played' : 'Lost'}
                              </span>
                              <span>{person.nickname || person.name}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Ate */}
                    {foods.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <span style={{ fontSize: 11.5, fontWeight: 700, opacity: 0.8, color: 'var(--aero-text)' }}>
                          Ate
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                          {foods.map((food) => (
                            <button
                              key={food}
                              type="button"
                              className="mood-chip selected"
                              style={{ padding: '3px 8px', fontSize: 11.5 }}
                              title="Click to remove"
                              onMouseEnter={() => soundEngine.playHover()}
                              onClick={() => handleRemoveFood(food)}
                            >
                              <span>🍽️</span>
                              <span>{food}</span>
                              <span style={{ opacity: 0.7 }}>×</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Watched */}
                    {watched.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <span style={{ fontSize: 11.5, fontWeight: 700, opacity: 0.8, color: 'var(--aero-text)' }}>
                          Watched
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                          {watched.map((item) => (
                            <button
                              key={item}
                              type="button"
                              className="mood-chip selected"
                              style={{ padding: '3px 8px', fontSize: 11.5 }}
                              title="Click to remove"
                              onMouseEnter={() => soundEngine.playHover()}
                              onClick={() => handleRemoveWatch(item)}
                            >
                              <span>📺</span>
                              <span>{item}</span>
                              <span style={{ opacity: 0.7 }}>×</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* RIGHT COLUMN: Selection (General Feeling Color + Log Details) */}
            <div className="aero-modal-col aero-modal-col--divided">
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8, color: 'var(--aero-text)' }}>
                  General Feeling Color{' '}
                  <span style={{ fontWeight: 400, opacity: 0.75 }}>(select 1 or mix multiple)</span>
                </div>
                <div className="mood-picker-grid">
                  {moods.map((m) => {
                    const active = selectedMoodIds.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        className={`mood-pick-btn ${active ? 'active' : ''}`}
                        style={
                          {
                            '--mood-color': m.color,
                            '--mood-glow': m.glow,
                          } as React.CSSProperties
                        }
                        onMouseEnter={() => soundEngine.playHover()}
                        onClick={() => toggleMood(m.id)}
                      >
                        <MoodIcon mood={m} size={32} />
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="aero-col-h-divider" />

              <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--aero-text)' }}>
                Log Details
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  className="aero-btn"
                  style={{
                    justifyContent: 'space-between',
                    padding: '10px 11px',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => {
                    soundEngine.playClick();
                    setNotesModalOpen(true);
                  }}
                >
                  <span>Add Note</span>
                  {notes.filter((n) => n.trim().length > 0).length > 0 && (
                    <span className="aero-pill" style={{ padding: '1px 6px', fontSize: 10.5 }}>
                      {notes.filter((n) => n.trim().length > 0).length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  className="aero-btn"
                  style={{
                    justifyContent: 'space-between',
                    padding: '10px 11px',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => {
                    soundEngine.playClick();
                    setSpendingModalOpen(true);
                  }}
                >
                  <span>Money Spent</span>
                  {spending.length > 0 && (
                    <span className="aero-pill aero-pill--spent" style={{ padding: '1px 6px', fontSize: 10.5 }}>
                      ₱{dayTotalSpent.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  className="aero-btn"
                  style={{
                    justifyContent: 'space-between',
                    padding: '10px 11px',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => {
                    soundEngine.playClick();
                    setMomentsModalOpen(true);
                  }}
                >
                  <span>Add Moment</span>
                  {selectedMoments.length > 0 && (
                    <span className="aero-pill aero-pill--moment" style={{ padding: '1px 6px', fontSize: 10.5 }}>
                      {selectedMoments.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  className="aero-btn"
                  style={{
                    justifyContent: 'space-between',
                    padding: '10px 11px',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => {
                    soundEngine.playClick();
                    setConnectionsModalOpen(true);
                  }}
                >
                  <span>New Connections?</span>
                  {people.length > 0 && (
                    <span className="aero-pill" style={{ padding: '1px 6px', fontSize: 10.5 }}>
                      {people.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  className="aero-btn"
                  style={{
                    justifyContent: 'space-between',
                    padding: '10px 11px',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => {
                    soundEngine.playClick();
                    setFoodModalOpen(true);
                  }}
                >
                  <span>What did I Eat?</span>
                  {foods.length > 0 && (
                    <span className="aero-pill" style={{ padding: '1px 6px', fontSize: 10.5 }}>
                      {foods.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  className="aero-btn"
                  style={{
                    justifyContent: 'space-between',
                    padding: '10px 11px',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => {
                    soundEngine.playClick();
                    setWatchModalOpen(true);
                  }}
                >
                  <span>What did I Watch?</span>
                  {watched.length > 0 && (
                    <span className="aero-pill" style={{ padding: '1px 6px', fontSize: 10.5 }}>
                      {watched.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  className="aero-btn"
                  disabled={selectedMoodIds.length === 0}
                  style={{
                    gridColumn: '1 / -1',
                    justifyContent: 'space-between',
                    padding: '10px 11px',
                    fontSize: 12,
                    fontWeight: 600,
                    opacity: selectedMoodIds.length === 0 ? 0.55 : 1,
                    cursor: selectedMoodIds.length === 0 ? 'not-allowed' : 'pointer',
                  }}
                  onMouseEnter={() => {
                    if (selectedMoodIds.length > 0) soundEngine.playHover();
                  }}
                  onClick={() => {
                    if (selectedMoodIds.length === 0) return;
                    soundEngine.playClick();
                    setTagsModalOpen(true);
                  }}
                >
                  <span>
                    {selectedMoodIds.length === 0
                      ? 'Specific Emotions (select feeling first)'
                      : 'Specific Emotions'}
                  </span>
                  {selectedTags.length > 0 && (
                    <span className="aero-pill" style={{ padding: '1px 6px', fontSize: 10.5 }}>
                      {selectedTags.length}/{MAX_EMOTION_TAGS}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
            <button
              type="button"
              className="aero-btn aero-btn-danger"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClear();
                onClear(dateKey);
                onClose();
              }}
            >
              <Trash2 size={14} />
              <span>Clear Day</span>
            </button>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="aero-btn"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick();
                  onClose();
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="aero-btn aero-btn-primary"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={handleSave}
              >
                <Save size={14} />
                <span>Save Day</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Moments & Highlights Picker Popup (above Day Editor) */}
      {momentsModalOpen && (
        <div
          className="aero-modal-backdrop"
          style={{ zIndex: 60 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              soundEngine.playClick();
              setMomentsModalOpen(false);
            }
          }}
        >
          <div className="aero-modal" style={{ maxWidth: 520 }}>
            <div className="aero-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13.5 }}>
                <span>★</span>
                <span>Moments & Highlights ({selectedMoments.length} selected)</span>
              </div>
              <button
                type="button"
                className="aero-win-btn close"
                style={{ width: 28, height: 22 }}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick();
                  setMomentsModalOpen(false);
                }}
              >
                <X size={13} />
              </button>
            </div>

            <div className="aero-modal-body" style={{ maxHeight: '72vh', overflowY: 'auto', gap: 12 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                {allMomentChoices.map((choice) => {
                  const active = selectedMoments.includes(choice.id);
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      className={`mood-chip ${active ? 'selected' : ''}`}
                      style={{ padding: '6px 11px', fontSize: 12 }}
                      onMouseEnter={() => soundEngine.playHover()}
                      onClick={() => toggleMoment(choice.id)}
                    >
                      <span>{choice.icon}</span>
                      <span>{choice.label}</span>
                      {active && <Check size={12} />}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: 6, paddingTop: 4 }}>
                <input
                  type="text"
                  className="aero-input"
                  style={{ padding: '6px 8px', fontSize: 12 }}
                  placeholder="Add custom moment (e.g. Birthday, Date, Meeting)..."
                  value={customMomentInput}
                  onChange={(e) => setCustomMomentInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomMoment();
                    }
                  }}
                />
                <button
                  type="button"
                  className="aero-btn aero-btn-primary"
                  style={{ padding: '6px 12px', fontSize: 12 }}
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={handleAddCustomMoment}
                >
                  <Plus size={13} />
                  Add
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="aero-btn aero-btn-primary"
                  onClick={() => {
                    soundEngine.playClick();
                    setMomentsModalOpen(false);
                  }}
                >
                  <Check size={14} />
                  <span>Done</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Specific Emotion Tags Picker Popup (above Day Editor) */}
      {tagsModalOpen && (
        <div
          className="aero-modal-backdrop"
          style={{ zIndex: 60 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              soundEngine.playClick();
              setTagsModalOpen(false);
            }
          }}
        >
          <div className="aero-modal" style={{ maxWidth: 620 }}>
            <div className="aero-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13.5 }}>
                <span>Specific Emotion Tags ({selectedTags.length}/{MAX_EMOTION_TAGS} max)</span>
              </div>
              <button
                type="button"
                className="aero-win-btn close"
                style={{ width: 28, height: 22 }}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick();
                  setTagsModalOpen(false);
                }}
              >
                <X size={13} />
              </button>
            </div>

            <div className="aero-modal-body" style={{ maxHeight: '74vh', overflowY: 'auto', gap: 12 }}>
              {selectedMoodGroups.map((group) => (
                <div key={group.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: 'var(--aero-text)' }}>
                    <MoodIcon mood={group} size={16} />
                    <span>{group.label}</span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {group.tags.map((tag) => {
                      const active = selectedTags.includes(tag);
                      const disabled = !active && selectedTags.length >= MAX_EMOTION_TAGS;
                      return (
                        <button
                          key={tag}
                          type="button"
                          className={`mood-chip ${active ? 'selected' : ''}`}
                          style={{
                            padding: '5px 10px',
                            fontSize: 12,
                            opacity: disabled ? 0.45 : 1,
                            cursor: disabled ? 'not-allowed' : 'pointer',
                          }}
                          disabled={disabled}
                          onMouseEnter={() => {
                            if (!disabled) soundEngine.playHover();
                          }}
                          onClick={() => toggleTag(tag, group.id)}
                        >
                          <MoodIcon mood={group} size={14} />
                          <span>{tag}</span>
                          {active && <Check size={12} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 4 }}>
                <button
                  type="button"
                  className="aero-btn aero-btn-primary"
                  onClick={() => {
                    soundEngine.playClick();
                    setTagsModalOpen(false);
                  }}
                >
                  <Check size={14} />
                  <span>Done</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Connections Popup — 2 columns: Left = Register New, Right = Existing + Logged Today */}
      {connectionsModalOpen && (
        <div
          className="aero-modal-backdrop"
          style={{ zIndex: 60 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              soundEngine.playClick();
              setConnectionsModalOpen(false);
            }
          }}
        >
          <div className="aero-modal" style={{ maxWidth: 880 }}>
            <div className="aero-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13.5 }}>
                <span>
                  New People & Connections ({people.length} logged today)
                </span>
              </div>
              <button
                type="button"
                className="aero-win-btn close"
                style={{ width: 28, height: 22 }}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick();
                  setConnectionsModalOpen(false);
                }}
              >
                <X size={13} />
              </button>
            </div>

            <div className="aero-modal-body" style={{ maxHeight: '78vh', overflowY: 'auto', gap: 12 }}>
              <div className="aero-modal-two-col">
                {/* LEFT PART: Register / Edit a New Person */}
                <div className="aero-modal-col" style={{ gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--aero-text)' }}>
                      {editingPersonId ? 'Edit Person' : 'Register New Connection'}
                    </span>
                    {editingPersonId && (
                      <button
                        type="button"
                        className="aero-btn"
                        style={{ padding: '2px 8px', fontSize: 11 }}
                        onClick={() => {
                          soundEngine.playClick();
                          resetRegisterForm();
                        }}
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>

                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 5, color: 'var(--aero-text)' }}>
                      Connection Status
                    </div>
                    <div className="person-status-pills">
                      <button
                        type="button"
                        className={`person-status-pill ${regStatus === 'met' ? 'active met' : ''}`}
                        onClick={() => {
                          soundEngine.playClick();
                          setRegStatus('met');
                        }}
                      >
                        <UserPlus size={12} />
                        <span>Got to know</span>
                      </button>
                      <button
                        type="button"
                        className={`person-status-pill ${regStatus === 'played' ? 'active played' : ''}`}
                        onClick={() => {
                          soundEngine.playClick();
                          setRegStatus('played');
                        }}
                      >
                        <Gamepad2 size={12} />
                        <span>Played / Hung out</span>
                      </button>
                      <button
                        type="button"
                        className={`person-status-pill ${regStatus === 'lost' ? 'active lost' : ''}`}
                        onClick={() => {
                          soundEngine.playClick();
                          setRegStatus('lost');
                        }}
                      >
                        <UserMinus size={12} />
                        <span>Lost connection</span>
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 4, color: 'var(--aero-text)' }}>
                        Nickname
                      </label>
                      <input
                        type="text"
                        className="aero-input"
                        style={{ width: '100%', padding: '6px 8px', fontSize: 12 }}
                        placeholder="e.g. Ciara"
                        value={regNickname}
                        onChange={(e) => setRegNickname(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 4, color: 'var(--aero-text)' }}>
                        Real Name
                      </label>
                      <input
                        type="text"
                        className="aero-input"
                        style={{ width: '100%', padding: '6px 8px', fontSize: 12 }}
                        placeholder="Full name (optional)"
                        value={regRealName}
                        onChange={(e) => setRegRealName(e.target.value)}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 4, color: 'var(--aero-text)' }}>
                        Birthday
                      </label>
                      <input
                        type="date"
                        className="aero-input"
                        style={{ width: '100%', padding: '6px 8px', fontSize: 12 }}
                        value={regBirthday}
                        onChange={(e) => setRegBirthday(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 4, color: 'var(--aero-text)' }}>
                        Sex
                      </label>
                      <select
                        className="aero-input"
                        style={{ width: '100%', padding: '6px 8px', fontSize: 12 }}
                        value={regSex}
                        onChange={(e) => setRegSex(e.target.value)}
                      >
                        <option value="">Prefer not to say</option>
                        <option value="Female">Female</option>
                        <option value="Male">Male</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 4, color: 'var(--aero-text)' }}>
                      Note
                    </label>
                    <textarea
                      className="aero-textarea"
                      rows={3}
                      style={{ width: '100%', resize: 'vertical' }}
                      placeholder="How you met, game/school, details..."
                      value={regNote}
                      onChange={(e) => setRegNote(e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 2 }}>
                    <button
                      type="button"
                      className="aero-btn aero-btn-primary"
                      disabled={!regNickname.trim() && !regRealName.trim()}
                      onClick={handleSaveRegisteredPerson}
                    >
                      <Save size={14} />
                      <span>{editingPersonId ? 'Update Person' : 'Register & Add'}</span>
                    </button>
                  </div>
                </div>

                {/* RIGHT PART: Select Existing Connections + Logged Today */}
                <div className="aero-modal-col aero-modal-col--divided" style={{ gap: 10 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--aero-text)' }}>
                    Existing Connections ({allPeopleSuggestions.length})
                  </div>

                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 4, opacity: 0.78, color: 'var(--aero-text)' }}>
                      Status when selecting
                    </div>
                    <div className="person-status-pills">
                      <button
                        type="button"
                        className={`person-status-pill ${personStatus === 'met' ? 'active met' : ''}`}
                        onMouseEnter={() => soundEngine.playHover()}
                        onClick={() => {
                          soundEngine.playClick();
                          setPersonStatus('met');
                        }}
                      >
                        <UserPlus size={12} />
                        <span>Got to know</span>
                      </button>
                      <button
                        type="button"
                        className={`person-status-pill ${personStatus === 'played' ? 'active played' : ''}`}
                        onMouseEnter={() => soundEngine.playHover()}
                        onClick={() => {
                          soundEngine.playClick();
                          setPersonStatus('played');
                        }}
                      >
                        <Gamepad2 size={12} />
                        <span>Played / Hung out</span>
                      </button>
                      <button
                        type="button"
                        className={`person-status-pill ${personStatus === 'lost' ? 'active lost' : ''}`}
                        onMouseEnter={() => soundEngine.playHover()}
                        onClick={() => {
                          soundEngine.playClick();
                          setPersonStatus('lost');
                        }}
                      >
                        <UserMinus size={12} />
                        <span>Lost connection</span>
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    className="aero-input"
                    style={{ width: '100%', padding: '6px 9px', fontSize: 12 }}
                    placeholder="Search existing by nickname or real name..."
                    value={selectPersonSearch}
                    onChange={(e) => setSelectPersonSearch(e.target.value)}
                  />

                  {filteredPeopleSuggestions.length === 0 ? (
                    <div style={{ opacity: 0.7, fontSize: 12, padding: '12px 0', textAlign: 'center' }}>
                      {allPeopleSuggestions.length === 0
                        ? 'No existing connections yet. Register one on the left!'
                        : 'No matching connections found.'}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 155, overflowY: 'auto' }}>
                      {filteredPeopleSuggestions.map((known) => (
                        <button
                          key={known.name.toLowerCase()}
                          type="button"
                          className="spending-row"
                          style={{
                            cursor: 'pointer',
                            textAlign: 'left',
                            width: '100%',
                            padding: '7px 10px',
                            border: '1px solid rgba(128, 134, 145, 0.22)',
                          }}
                          onMouseEnter={() => soundEngine.playHover()}
                          onClick={() => handleQuickAddKnownPerson(known)}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0, color: 'var(--aero-text)' }}>
                            <span style={{ fontWeight: 700, fontSize: 12.5 }}>
                              {known.nickname || known.name}
                            </span>
                            {known.realName && known.realName !== (known.nickname || known.name) && (
                              <span style={{ fontSize: 11.5, opacity: 0.78 }}>({known.realName})</span>
                            )}
                            {known.sex && (
                              <span style={{ fontSize: 11, opacity: 0.75 }}>· {known.sex}</span>
                            )}
                            {known.birthday && (
                              <span style={{ fontSize: 11, opacity: 0.75 }}>· 🎂 {known.birthday}</span>
                            )}
                          </div>
                          <span style={{ fontSize: 11.5, fontWeight: 700, color: '#38bdf8', flexShrink: 0 }}>
                            + Add
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {people.length > 0 && (
                    <>
                      <div className="aero-col-h-divider" />
                      <div style={{ fontSize: 11.5, fontWeight: 700, opacity: 0.85, color: 'var(--aero-text)' }}>
                        Logged Today ({people.length})
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 145, overflowY: 'auto' }}>
                        {people.map((person) => (
                          <div key={person.id} className="spending-row">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                              <span className={`person-badge ${person.status}`}>
                                {person.status === 'met'
                                  ? 'Got to know'
                                  : person.status === 'played'
                                    ? 'Played'
                                    : 'Lost'}
                              </span>
                              <span style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {person.nickname || person.name}
                              </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                              <select
                                className="person-inline-select"
                                value={person.status}
                                aria-label={`Change status for ${person.name}`}
                                onChange={(e) =>
                                  handleChangePersonStatus(
                                    person.id,
                                    e.target.value as PersonConnectionStatus
                                  )
                                }
                              >
                                <option value="met">Got to know</option>
                                <option value="played">Played</option>
                                <option value="lost">Lost</option>
                              </select>
                              <button
                                type="button"
                                className="aero-btn"
                                style={{ padding: '2px 6px', fontSize: 11 }}
                                title="Edit person details"
                                onClick={() => openRegisterPersonModal(undefined, person)}
                              >
                                <Pencil size={11} />
                              </button>
                              <button
                                type="button"
                                className="aero-btn"
                                style={{ padding: '1px 6px', fontSize: 11 }}
                                title="Remove person"
                                onClick={() => handleRemovePerson(person.id)}
                              >
                                ×
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="aero-btn aero-btn-primary"
                  onClick={() => {
                    soundEngine.playClick();
                    setConnectionsModalOpen(false);
                  }}
                >
                  <Check size={14} />
                  <span>Done</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* What Did I Eat? Popup (above Day Editor) */}
      {foodModalOpen && (
        <div
          className="aero-modal-backdrop"
          style={{ zIndex: 60 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              soundEngine.playClick();
              setFoodModalOpen(false);
            }
          }}
        >
          <div className="aero-modal" style={{ maxWidth: 500 }}>
            <div className="aero-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13.5 }}>
                <Utensils size={15} color="#10b981" />
                <span>What Did I Eat? ({foods.length} logged)</span>
              </div>
              <button
                type="button"
                className="aero-win-btn close"
                style={{ width: 28, height: 22 }}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick();
                  setFoodModalOpen(false);
                }}
              >
                <X size={13} />
              </button>
            </div>

            <div className="aero-modal-body" style={{ maxHeight: '74vh', overflowY: 'auto', gap: 11 }}>
              {foods.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {foods.map((food) => (
                    <button
                      key={food}
                      type="button"
                      className="mood-chip selected"
                      style={{ padding: '5px 10px', fontSize: 12 }}
                      onMouseEnter={() => soundEngine.playHover()}
                      onClick={() => handleRemoveFood(food)}
                    >
                      <span>🍽️</span>
                      <span>{food}</span>
                      <span style={{ opacity: 0.75 }}>×</span>
                    </button>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="text"
                  className="aero-input"
                  style={{ flex: 1, padding: '6px 9px', fontSize: 12 }}
                  placeholder="Type food or drink (e.g. Chicken Burger)..."
                  autoFocus
                  value={foodInput}
                  onChange={(e) => setFoodInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddFood();
                    }
                  }}
                />
                <button
                  type="button"
                  className="aero-btn aero-btn-primary"
                  style={{ padding: '6px 12px', fontSize: 12 }}
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => handleAddFood()}
                >
                  <Plus size={13} />
                  Add
                </button>
              </div>

              {filteredFoodSuggestions.length > 0 && (
                <div>
                  <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 6, opacity: 0.8, color: 'var(--aero-text)' }}>
                    Quick Suggestions
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
                    {filteredFoodSuggestions.map((item) => {
                      const alreadyAdded = foods.some((f) => f.toLowerCase() === item.toLowerCase());
                      return (
                        <button
                          key={item}
                          type="button"
                          className={`mood-chip ${alreadyAdded ? 'selected' : ''}`}
                          style={{ padding: '5px 10px', fontSize: 11.5 }}
                          onMouseEnter={() => soundEngine.playHover()}
                          onClick={() => (alreadyAdded ? handleRemoveFood(item) : handleAddFood(item))}
                        >
                          <span>🍽️</span>
                          <span>{item}</span>
                          {alreadyAdded && <Check size={11} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 2 }}>
                <button
                  type="button"
                  className="aero-btn aero-btn-primary"
                  onClick={() => {
                    soundEngine.playClick();
                    setFoodModalOpen(false);
                  }}
                >
                  <Check size={14} />
                  <span>Done</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* What Did I Watch? Popup (above Day Editor) */}
      {watchModalOpen && (
        <div
          className="aero-modal-backdrop"
          style={{ zIndex: 60 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              soundEngine.playClick();
              setWatchModalOpen(false);
            }
          }}
        >
          <div className="aero-modal" style={{ maxWidth: 500 }}>
            <div className="aero-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13.5 }}>
                <Tv size={15} color="#a855f7" />
                <span>What Did I Watch? ({watched.length} logged)</span>
              </div>
              <button
                type="button"
                className="aero-win-btn close"
                style={{ width: 28, height: 22 }}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick();
                  setWatchModalOpen(false);
                }}
              >
                <X size={13} />
              </button>
            </div>

            <div className="aero-modal-body" style={{ maxHeight: '74vh', overflowY: 'auto', gap: 11 }}>
              {watched.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {watched.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className="mood-chip selected"
                      style={{ padding: '5px 10px', fontSize: 12 }}
                      onMouseEnter={() => soundEngine.playHover()}
                      onClick={() => handleRemoveWatch(item)}
                    >
                      <span>📺</span>
                      <span>{item}</span>
                      <span style={{ opacity: 0.75 }}>×</span>
                    </button>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="text"
                  className="aero-input"
                  style={{ flex: 1, padding: '6px 9px', fontSize: 12 }}
                  placeholder="Type movie, anime, series, or video..."
                  autoFocus
                  value={watchInput}
                  onChange={(e) => setWatchInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddWatch();
                    }
                  }}
                />
                <button
                  type="button"
                  className="aero-btn aero-btn-primary"
                  style={{ padding: '6px 12px', fontSize: 12 }}
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => handleAddWatch()}
                >
                  <Plus size={13} />
                  Add
                </button>
              </div>

              {filteredWatchSuggestions.length > 0 && (
                <div>
                  <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 6, opacity: 0.8, color: 'var(--aero-text)' }}>
                    Quick Suggestions
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
                    {filteredWatchSuggestions.map((item) => {
                      const alreadyAdded = watched.some((w) => w.toLowerCase() === item.toLowerCase());
                      return (
                        <button
                          key={item}
                          type="button"
                          className={`mood-chip ${alreadyAdded ? 'selected' : ''}`}
                          style={{ padding: '5px 10px', fontSize: 11.5 }}
                          onMouseEnter={() => soundEngine.playHover()}
                          onClick={() => (alreadyAdded ? handleRemoveWatch(item) : handleAddWatch(item))}
                        >
                          <span>📺</span>
                          <span>{item}</span>
                          {alreadyAdded && <Check size={11} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 2 }}>
                <button
                  type="button"
                  className="aero-btn aero-btn-primary"
                  onClick={() => {
                    soundEngine.playClick();
                    setWatchModalOpen(false);
                  }}
                >
                  <Check size={14} />
                  <span>Done</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Day Notes Popup (above Day Editor) */}
      {notesModalOpen && (
        <div
          className="aero-modal-backdrop"
          style={{ zIndex: 60 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              soundEngine.playClick();
              setNotesModalOpen(false);
            }
          }}
        >
          <div className="aero-modal" style={{ maxWidth: 520 }}>
            <div className="aero-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13.5 }}>
                <span>Day Notes ({notes.filter((n) => n.trim().length > 0).length})</span>
              </div>
              <button
                type="button"
                className="aero-win-btn close"
                style={{ width: 28, height: 22 }}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick();
                  setNotesModalOpen(false);
                }}
              >
                <X size={13} />
              </button>
            </div>

            <div className="aero-modal-body" style={{ maxHeight: '74vh', overflowY: 'auto', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11.5, opacity: 0.78, color: 'var(--aero-text)' }}>
                  Add one or more notes for this day.
                </span>
                <button
                  type="button"
                  className="aero-btn"
                  style={{ padding: '4px 10px', fontSize: 11.5 }}
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={handleAddNote}
                >
                  <Plus size={12} />
                  <span>Add Note</span>
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {notes.map((n, idx) => (
                  <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {notes.length > 1 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 11, fontWeight: 700, opacity: 0.72, color: 'var(--aero-text)' }}>
                          Note #{idx + 1}
                        </span>
                        <button
                          type="button"
                          className="aero-btn"
                          style={{ padding: '1px 6px', fontSize: 11 }}
                          title="Remove note"
                          onMouseEnter={() => soundEngine.playHover()}
                          onClick={() => handleRemoveNote(idx)}
                        >
                          ×
                        </button>
                      </div>
                    )}
                    <textarea
                      className="aero-textarea"
                      rows={notes.length > 1 ? 4 : 6}
                      style={{ minHeight: notes.length > 1 ? 88 : 140, resize: 'vertical' }}
                      placeholder={
                        notes.length > 1
                          ? `Write note #${idx + 1}...`
                          : 'Write anything about this day...'
                      }
                      autoFocus={idx === notes.length - 1}
                      value={n}
                      onChange={(e) => handleUpdateNote(idx, e.target.value)}
                    />
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 2 }}>
                <button
                  type="button"
                  className="aero-btn aero-btn-primary"
                  onClick={() => {
                    soundEngine.playClick();
                    setNotesModalOpen(false);
                  }}
                >
                  <Check size={14} />
                  <span>Done</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Money Spent Popup (above Day Editor) */}
      {spendingModalOpen && (
        <div
          className="aero-modal-backdrop"
          style={{ zIndex: 60 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              soundEngine.playClick();
              setSpendingModalOpen(false);
            }
          }}
        >
          <div className="aero-modal" style={{ maxWidth: 860 }}>
            <div className="aero-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13.5 }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 18,
                    height: 18,
                    borderRadius: 4,
                    background: 'rgba(46, 204, 113, 0.2)',
                    color: '#2ecc71',
                    fontWeight: 800,
                    fontSize: 12,
                  }}
                >
                  ₱
                </span>
                <span>
                  Money Spent · Total: ₱{dayTotalSpent.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                </span>
              </div>
              <button
                type="button"
                className="aero-win-btn close"
                style={{ width: 28, height: 22 }}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick();
                  setSpendingModalOpen(false);
                }}
              >
                <X size={13} />
              </button>
            </div>

            <div className="aero-modal-body" style={{ maxHeight: '76vh', overflowY: 'auto', gap: 12 }}>
              <div className="aero-modal-two-col" style={{ gridTemplateColumns: '1.4fr 1fr', height: 350 }}>
                {/* LEFT COLUMN: Add Transaction + Logged Items */}
                <div className="aero-modal-col" style={{ gap: 11 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', gap: 6, fontSize: 11, fontWeight: 700, opacity: 0.75, color: 'var(--aero-text)' }}>
                      <span style={{ flex: 1 }}>Item / Transaction</span>
                      <span style={{ width: 54, textAlign: 'center' }}>Qty</span>
                      <span style={{ flex: 0.85 }}>Price (₱)</span>
                      <span style={{ width: 64 }} />
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        type="text"
                        className="aero-input"
                        style={{ flex: 1, padding: '6px 9px', fontSize: 12 }}
                        placeholder="e.g. Transport Fee, Lunch..."
                        autoFocus
                        value={txLabel}
                        onChange={(e) => setTxLabel(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddSpending();
                          }
                        }}
                      />
                      <input
                        type="number"
                        min="1"
                        step="1"
                        className="aero-input"
                        style={{ width: 54, padding: '6px 6px', fontSize: 12, textAlign: 'center' }}
                        title="Quantity (No. of items)"
                        placeholder="Qty"
                        value={txQty}
                        onChange={(e) => setTxQty(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddSpending();
                          }
                        }}
                      />
                      <input
                        ref={priceInputRef}
                        type="number"
                        min="0"
                        step="any"
                        className="aero-input"
                        style={{ flex: 0.85, padding: '6px 8px', fontSize: 12 }}
                        placeholder="₱ 0.00"
                        value={txPrice}
                        onChange={(e) => setTxPrice(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddSpending();
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="aero-btn aero-btn-primary"
                        style={{ padding: '5px 10px', fontSize: 12, width: 64, justifyContent: 'center' }}
                        onMouseEnter={() => soundEngine.playHover()}
                        onClick={handleAddSpending}
                      >
                        <Plus size={13} />
                        Add
                      </button>
                    </div>
                  </div>

                  {spending.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 280, overflowY: 'auto' }}>
                      {spending.map((item) => {
                        const qty = item.quantity ?? 1;
                        const unitPrice = item.unitPrice ?? item.amount;
                        const isEditing = editingTxId === item.id;

                        if (isEditing) {
                          return (
                            <div key={item.id} className="spending-row">
                              <input
                                type="text"
                                className="aero-input"
                                style={{ flex: 1.4, padding: '3px 6px', fontSize: 11.5 }}
                                value={editTxLabel}
                                onChange={(e) => setEditTxLabel(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    saveEditSpending(item.id);
                                  }
                                }}
                              />
                              <input
                                type="number"
                                min="1"
                                step="1"
                                className="aero-input"
                                style={{ width: 46, padding: '3px 4px', fontSize: 11.5, textAlign: 'center' }}
                                value={editTxQty}
                                onChange={(e) => setEditTxQty(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    saveEditSpending(item.id);
                                  }
                                }}
                              />
                              <input
                                type="number"
                                min="0"
                                step="any"
                                className="aero-input"
                                style={{ width: 68, padding: '3px 6px', fontSize: 11.5 }}
                                value={editTxPrice}
                                onChange={(e) => setEditTxPrice(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    saveEditSpending(item.id);
                                  }
                                }}
                              />
                              <button
                                type="button"
                                className="aero-btn aero-btn-primary"
                                style={{ padding: '3px 6px', fontSize: 11 }}
                                title="Save"
                                onClick={() => saveEditSpending(item.id)}
                              >
                                <Check size={12} />
                              </button>
                              <button
                                type="button"
                                className="aero-btn"
                                style={{ padding: '2px 6px', fontSize: 11 }}
                                title="Cancel"
                                onClick={() => setEditingTxId(null)}
                              >
                                ×
                              </button>
                            </div>
                          );
                        }

                        return (
                          <div key={item.id} className="spending-row">
                            <span style={{ fontWeight: 600 }}>
                              {item.label}
                              {qty > 1 && (
                                <span style={{ opacity: 0.72, fontWeight: 500, marginLeft: 6 }}>
                                  ({qty} × ₱{unitPrice.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })})
                                </span>
                              )}
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                              <span style={{ fontWeight: 700, marginRight: 3 }}>
                                ₱{item.amount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                              </span>
                              <button
                                type="button"
                                className="aero-btn"
                                style={{ padding: '2px 6px', fontSize: 11 }}
                                title="Edit item"
                                onClick={() => startEditSpending(item)}
                              >
                                <Pencil size={11} />
                              </button>
                              <button
                                type="button"
                                className="aero-btn"
                                style={{ padding: '1px 6px', fontSize: 11 }}
                                title="Remove item"
                                onClick={() => handleRemoveSpending(item.id)}
                              >
                                ×
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ opacity: 0.72, fontSize: 12, padding: '18px 0', textAlign: 'center' }}>
                      No spending logged for this day yet.
                    </div>
                  )}
                </div>

                {/* RIGHT COLUMN: Quick Suggestions */}
                <div className="aero-modal-col aero-modal-col--divided" style={{ gap: 8 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--aero-text)' }}>
                    Quick Suggestions
                  </div>
                  {allTxSuggestions.length > 0 ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxHeight: 310, overflowY: 'auto', alignContent: 'flex-start' }}>
                      {allTxSuggestions.map((suggestion) => {
                        const active = txLabel.trim().toLowerCase() === suggestion.toLowerCase();
                        return (
                          <button
                            key={suggestion}
                            type="button"
                            className={`mood-chip ${active ? 'selected' : ''}`}
                            style={{ padding: '5px 10px', fontSize: 11.5 }}
                            onMouseEnter={() => soundEngine.playHover()}
                            onClick={() => {
                              soundEngine.playClick();
                              setTxLabel(suggestion);
                              priceInputRef.current?.focus();
                            }}
                          >
                            <span>{suggestion}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ opacity: 0.7, fontSize: 12, padding: '12px 0' }}>
                      No matching suggestions.
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 2 }}>
                <button
                  type="button"
                  className="aero-btn aero-btn-primary"
                  onClick={() => {
                    soundEngine.playClick();
                    setSpendingModalOpen(false);
                  }}
                >
                  <Check size={14} />
                  <span>Done</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
