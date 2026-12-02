import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  ListOrdered,
  Plus,
  Sparkles,
  Trash2,
  Video,
} from 'lucide-react';
import { makeId } from '../../services/firestoreService';
import type { WhyChooseCardItem, WhyChooseIconType } from '../../types/academy';

const ICON_OPTIONS: { value: WhyChooseIconType; label: string }[] = [
  { value: 'graduation', label: 'Graduation Cap (Instructors)' },
  { value: 'laptop', label: 'Laptop / Code (Projects)' },
  { value: 'award', label: 'Certificate Seal (Awards)' },
  { value: 'clock', label: 'Clock (Self-Paced)' },
  { value: 'book', label: 'Book (Curriculum)' },
  { value: 'shield', label: 'Shield (Verified Quality)' },
  { value: 'sparkles', label: 'Sparkles (Highlights)' },
  { value: 'users', label: 'Community / Mentors' },
];

export interface LearningJourneyStep {
  step: string;
  title: string;
  description: string;
}

interface WhyChooseAndJourneyEditorProps {
  tutorialsSectionTitle: string;
  tutorialsSectionSubtitle: string;
  onChangeTutorialsTitle: (v: string) => void;
  onChangeTutorialsSubtitle: (v: string) => void;

  whyChooseSectionTitle: string;
  whyChooseSectionSubtitle: string;
  whyChooseCards: WhyChooseCardItem[];
  onChangeWhyChooseTitle: (v: string) => void;
  onChangeWhyChooseSubtitle: (v: string) => void;
  onChangeWhyChooseCards: (next: WhyChooseCardItem[]) => void;

  learningJourneyTitle: string;
  learningJourneySubtitle: string;
  learningPathSteps: LearningJourneyStep[];
  onChangeJourneyTitle: (v: string) => void;
  onChangeJourneySubtitle: (v: string) => void;
  onChangeJourneySteps: (next: LearningJourneyStep[]) => void;
}

export function WhyChooseAndJourneyEditor({
  tutorialsSectionTitle,
  tutorialsSectionSubtitle,
  onChangeTutorialsTitle,
  onChangeTutorialsSubtitle,
  whyChooseSectionTitle,
  whyChooseSectionSubtitle,
  whyChooseCards,
  onChangeWhyChooseTitle,
  onChangeWhyChooseSubtitle,
  onChangeWhyChooseCards,
  learningJourneyTitle,
  learningJourneySubtitle,
  learningPathSteps,
  onChangeJourneyTitle,
  onChangeJourneySubtitle,
  onChangeJourneySteps,
}: WhyChooseAndJourneyEditorProps) {
  const moveCard = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= whyChooseCards.length) return;
    const copy = [...whyChooseCards];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    onChangeWhyChooseCards(copy);
  };

  const moveStep = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= learningPathSteps.length) return;
    const copy = [...learningPathSteps];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    onChangeJourneySteps(
      copy.map((item, idx) => ({
        ...item,
        step: String(idx + 1).padStart(2, '0'),
      }))
    );
  };

  return (
    <div className="space-y-5">
      {/* Focused Video Tutorials Section Header */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Video className="w-4 h-4 text-[#1D4ED8]" />
              Focused Video Tutorials Showcase Header
            </h4>
            <p className="text-[11px] text-slate-500">
              Customize the dark showcase heading &amp; subtitle. Manage video URLs and categories in Tutorials.
            </p>
          </div>
          <Link
            to="/admin/tutorials"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white font-semibold text-xs hover:bg-[#1D4ED8] transition-colors"
          >
            Manage Video URLs
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold mb-1">Section Title</label>
            <input
              value={tutorialsSectionTitle}
              maxLength={140}
              onChange={(e) => onChangeTutorialsTitle(e.target.value)}
              placeholder="Focused Video Tutorials"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Section Subtitle</label>
            <input
              value={tutorialsSectionSubtitle}
              maxLength={400}
              onChange={(e) => onChangeTutorialsSubtitle(e.target.value)}
              placeholder="The valuable tutorials crafted by our community of certified educators and industry experts"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Why Choose Professional's Academy Editor */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Sparkles className="w-4 h-4 text-[#1D4ED8]" />
              Why Choose Professional&apos;s Academy Segment
            </h4>
            <p className="text-[11px] text-slate-500">
              Customize the centered heading, subtitle, icons, and cards for this homepage segment.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onChangeWhyChooseCards([
                ...whyChooseCards,
                {
                  id: makeId('wc'),
                  icon: 'graduation',
                  title: '',
                  description: '',
                },
              ])
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white font-semibold text-xs hover:bg-[#1E40AF] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Feature Card
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold mb-1">Segment Title</label>
            <input
              value={whyChooseSectionTitle}
              maxLength={140}
              onChange={(e) => onChangeWhyChooseTitle(e.target.value)}
              placeholder="Why Choose Professional's Academy?"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Segment Subtitle</label>
            <input
              value={whyChooseSectionSubtitle}
              maxLength={400}
              onChange={(e) => onChangeWhyChooseSubtitle(e.target.value)}
              placeholder="We're committed to providing the best learning experience"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          {whyChooseCards.map((card, idx) => (
            <div
              key={card.id}
              className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0B1F3A] dark:text-slate-200">
                  Card #{idx + 1}: {card.title || 'Untitled Highlight'}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveCard(idx, -1)}
                    aria-label="Move card up"
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-[#1D4ED8] disabled:opacity-40"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === whyChooseCards.length - 1}
                    onClick={() => moveCard(idx, 1)}
                    aria-label="Move card down"
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-[#1D4ED8] disabled:opacity-40"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeWhyChooseCards(whyChooseCards.filter((item) => item.id !== card.id))
                    }
                    aria-label="Delete feature card"
                    className="p-1.5 rounded text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Icon</label>
                  <select
                    value={card.icon}
                    onChange={(e) =>
                      onChangeWhyChooseCards(
                        whyChooseCards.map((c) =>
                          c.id === card.id ? { ...c, icon: e.target.value as WhyChooseIconType } : c
                        )
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    {ICON_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Card Title</label>
                  <input
                    value={card.title}
                    maxLength={120}
                    onChange={(e) =>
                      onChangeWhyChooseCards(
                        whyChooseCards.map((c) =>
                          c.id === card.id ? { ...c, title: e.target.value } : c
                        )
                      )
                    }
                    placeholder="Expert Instructors"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Description</label>
                  <input
                    value={card.description}
                    maxLength={350}
                    onChange={(e) =>
                      onChangeWhyChooseCards(
                        whyChooseCards.map((c) =>
                          c.id === card.id ? { ...c, description: e.target.value } : c
                        )
                      )
                    }
                    placeholder="Learn from industry professionals with years of experience."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Your Learning Journey Editor */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <ListOrdered className="w-4 h-4 text-[#DC2626]" />
              Your Learning Journey Segment
            </h4>
            <p className="text-[11px] text-slate-500">
              Manage the numbered learning milestones displayed in the Your Learning Journey section.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onChangeJourneySteps([
                ...learningPathSteps,
                {
                  step: String(learningPathSteps.length + 1).padStart(2, '0'),
                  title: '',
                  description: '',
                },
              ])
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#DC2626] text-white font-semibold text-xs hover:bg-[#B91C1C] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Journey Step
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold mb-1">Section Title</label>
            <input
              value={learningJourneyTitle}
              maxLength={140}
              onChange={(e) => onChangeJourneyTitle(e.target.value)}
              placeholder="Your Learning Journey"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Section Subtitle</label>
            <input
              value={learningJourneySubtitle}
              maxLength={400}
              onChange={(e) => onChangeJourneySubtitle(e.target.value)}
              placeholder="Follow a structured path to success"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          {learningPathSteps.map((step, idx) => (
            <div
              key={`${step.step}-${idx}`}
              className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#DC2626] text-white font-bold text-[11px] flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <span className="text-xs font-bold text-[#0B1F3A] dark:text-slate-200">
                    {step.title || `Journey Step ${idx + 1}`}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveStep(idx, -1)}
                    aria-label="Move step up"
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-[#1D4ED8] disabled:opacity-40"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === learningPathSteps.length - 1}
                    onClick={() => moveStep(idx, 1)}
                    aria-label="Move step down"
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-[#1D4ED8] disabled:opacity-40"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeJourneySteps(
                        learningPathSteps
                          .filter((_, i) => i !== idx)
                          .map((item, i) => ({
                            ...item,
                            step: String(i + 1).padStart(2, '0'),
                          }))
                      )
                    }
                    aria-label="Delete journey step"
                    className="p-1.5 rounded text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Step Title</label>
                  <input
                    value={step.title}
                    maxLength={120}
                    onChange={(e) =>
                      onChangeJourneySteps(
                        learningPathSteps.map((s, i) =>
                          i === idx ? { ...s, title: e.target.value } : s
                        )
                      )
                    }
                    placeholder="Choose Your Course"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-semibold mb-1">Step Description</label>
                  <input
                    value={step.description}
                    maxLength={400}
                    onChange={(e) =>
                      onChangeJourneySteps(
                        learningPathSteps.map((s, i) =>
                          i === idx ? { ...s, description: e.target.value } : s
                        )
                      )
                    }
                    placeholder="Browse our catalog and find the perfect course that matches your goals and interests."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
