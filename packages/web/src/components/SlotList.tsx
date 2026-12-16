import { useRef, useState } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { RoutineSlot } from '../types';
import { ConfirmDialog, Icon } from './ui';
import { dragAccessibility, moveItem, positionsLabel, useLongPress, verticalOnly } from './sortable';

const renumber = (slots: RoutineSlot[]) => slots.map((slot, index) => ({ ...slot, position: index + 1 }));

/** Copies of the chosen slots go to the end of the routine, in their order. */
export function duplicateSlots(slots: RoutineSlot[], indexes: Set<number>): RoutineSlot[] {
  return renumber([...slots, ...slots.filter((_, index) => indexes.has(index)).map(({ id: _id, ...slot }) => slot)]);
}

export function removeSlots(slots: RoutineSlot[], indexes: Set<number>): RoutineSlot[] {
  return renumber(slots.filter((_, index) => !indexes.has(index)));
}

export function moveSlot(slots: RoutineSlot[], from: number, to: number): RoutineSlot[] {
  const moved = moveItem(slots, from, to);
  return moved === slots ? slots : renumber(moved);
}

function SortableSlot({ id, draggable, className, children }: { id: string; draggable: boolean; className: string; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id, disabled: !draggable, attributes: { roleDescription: 'element układu do przeniesienia' } });
  return <div ref={setNodeRef} className={`${className} ${isDragging ? 'dragging' : ''}`} style={{ transform: CSS.Translate.toString(transform), transition }}>
    {children}
    {draggable && <button type="button" ref={setActivatorNodeRef} className="drag-handle" aria-label="Przeciągnij, aby zmienić kolejność" {...attributes} {...listeners}><Icon name="grip"/></button>}
  </div>;
}

/**
 * Elements of a routine template, edited like positions in an entry: tap replaces the element,
 * long press selects (then duplicate or delete), the handle on the right reorders.
 */
export function SlotList({ slots, onChange, onPick, describe, duplicateIds }: {
  slots: RoutineSlot[];
  onChange: (slots: RoutineSlot[]) => void;
  /** Opens the element picker for this position (`slots.length` adds a new one). */
  onPick: (index: number) => void;
  describe: (slot: RoutineSlot) => { code: string; name: string };
  duplicateIds?: Set<string>;
}) {
  const [selection, setSelection] = useState<Set<number> | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const longPress = useLongPress((key) => setSelection((current) => new Set(current ?? []).add(Number(key))));
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  // Stable ids for drag and drop; a replaced slot is a new object with a new id, which is harmless.
  const keys = useRef(new WeakMap<RoutineSlot, string>()); const counter = useRef(0);
  const keyOf = (slot: RoutineSlot) => { let key = keys.current.get(slot); if (!key) { key = `slot-${++counter.current}`; keys.current.set(slot, key); } return key; };
  function toggle(index: number) {
    setSelection((current) => { const next = new Set(current ?? []); if (next.has(index)) next.delete(index); else next.add(index); return next.size ? next : null; });
  }
  function reorder({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const ids = slots.map(keyOf);
    onChange(moveSlot(slots, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))));
  }
  const count = selection?.size ?? 0;
  return <div className="slot-list">
    <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[verticalOnly]} accessibility={dragAccessibility} onDragEnd={reorder}>
      <SortableContext items={slots.map(keyOf)} strategy={verticalListSortingStrategy}>
        {slots.map((slot, index) => {
          const picked = !!selection?.has(index); const { code, name } = describe(slot); const repeated = !!duplicateIds?.has(slot.elementId);
          return <SortableSlot key={keyOf(slot)} id={keyOf(slot)} draggable={!selection && slots.length > 1} className={`slot ${repeated ? 'duplicate' : ''} ${picked ? 'selected' : ''}`}>
            <span className="slot-number">{picked ? <Icon name="check"/> : index + 1}</span>
            <button type="button" className="slot-main" aria-pressed={selection ? picked : undefined} {...longPress.handlers(String(index))} onClick={() => { if (longPress.consumed()) return; if (selection) toggle(index); else onPick(index); }}>
              <strong>{code}</strong><small>{name}</small>
            </button>
            {repeated && <span className="duplicate-tag">powtórzenie</span>}
          </SortableSlot>;
        })}
      </SortableContext>
    </DndContext>
    {selection ? <div className="slot-selection-bar"><span><strong>{count}</strong> zaznaczone</span><div>
      <button type="button" className="button secondary" onClick={() => setSelection(null)}>Anuluj</button>
      <button type="button" className="button secondary" onClick={() => { onChange(duplicateSlots(slots, selection)); setSelection(null); }}>Duplikuj</button>
      <button type="button" className="button danger" onClick={() => setConfirmDelete(true)}>Usuń</button>
    </div></div>
      : <button type="button" className="add-slot" onClick={() => onPick(slots.length)}><Icon name="plus"/> Dodaj element na pozycji {slots.length + 1}</button>}
    {!selection && slots.length > 0 && <p className="slot-help">Dotknij, aby zmienić element · przytrzymaj, aby zaznaczyć · uchwyt po prawej zmienia kolejność</p>}
    {confirmDelete && selection && <ConfirmDialog title={count === 1 ? 'Usunąć element z układu?' : `Usunąć ${positionsLabel(count)} z układu?`} confirmLabel="Tak, usuń" onCancel={() => setConfirmDelete(false)} onConfirm={() => { onChange(removeSlots(slots, selection)); setSelection(null); setConfirmDelete(false); }}>
      <p>Zmiana dotyczy szablonu i zapisze się po kliknięciu „Zapisz”. Dawne treningi zachowają własne migawki.</p>
    </ConfirmDialog>}
  </div>;
}
