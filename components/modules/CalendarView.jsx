'use client';

// Calendar view — React port of js/modules/calendar.js: week grid with
// pastel event blocks (9–17), month view, agenda + persistent tasks rail,
// conflict warnings, click-to-create on empty cells.

import { useMemo, useState } from 'react';
import { useCollection, useModal } from '@/components/modules/hooks';
import { Store } from '@/lib/store';
import { Toast } from '@/lib/toast';
import { isoDate } from '@/lib/format';
import { Field, collector } from '@/components/ui/Field';
import { PageHeader, Btn, EmptyState, DetailGrid, DetailItem } from '@/components/ui/primitives';
import Ic from '@/components/ui/Ic';

const HOURS = [9, 10, 11, 12, 13, 14, 15, 16];
const ROW_H = 56;
const TASK_GROUPS = ['This week', 'Team tasks', 'Books to read'];
const TYPE_OPTIONS = [
    { value: 'blue', label: 'Meeting (blue)' },
    { value: 'green', label: 'Personal (green)' },
    { value: 'peach', label: 'Work (peach)' },
    { value: 'lilac', label: 'Demo (lilac)' },
];

function mondayOf(d) {
    const date = new Date(d);
    const day = (date.getDay() + 6) % 7;
    date.setDate(date.getDate() - day);
    date.setHours(0, 0, 0, 0);
    return date;
}
function isSameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
function fmtHour(h) {
    const hour = Math.floor(h);
    const minutes = Math.round((h - hour) * 60);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hr12 = hour % 12 === 0 ? 12 : hour % 12;
    return minutes ? `${hr12}:${String(minutes).padStart(2, '0')} ${ampm}` : `${hr12} ${ampm}`;
}
function fmtDuration(hours) {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return m ? `${h}h ${m}m` : `${h}h`;
}

/* Concurrent events share the day column: each event in a cluster gets its
   own side-by-side slot instead of painting over the others. */
function overlapSlots(dayEvents) {
    const byStart = [...dayEvents].sort((a, b) => a.start - b.start || a.end - b.end);
    return byStart.map((e) => {
        const group = [e];
        for (let grew = true; grew;) {
            grew = false;
            for (const o of byStart) {
                if (group.includes(o)) continue;
                if (group.some((g) => o.start < g.end && g.start < o.end)) { group.push(o); grew = true; }
            }
        }
        return { e, col: group.indexOf(e), cols: group.length };
    });
}

export default function CalendarView() {
    const modal = useModal();
    const events = useCollection('events');
    const tasks = useCollection('tasks');
    const [view, setView] = useState('week');
    const [weekStart, setWeekStart] = useState(() => mondayOf(new Date()));
    const [monthCursor, setMonthCursor] = useState(() => new Date());

    const today = new Date();
    const days = useMemo(() => Array.from({ length: 5 }, (_, i) => {
        const d = new Date(weekStart);
        d.setDate(d.getDate() + i);
        return d;
    }), [weekStart]);
    const isThisWeek = isSameDay(weekStart, mondayOf(today));

    const title = view === 'month'
        ? monthCursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
        : (() => {
            const end = new Date(weekStart);
            end.setDate(end.getDate() + 4);
            const fmt = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            return `${fmt(weekStart)} – ${fmt(end)}, ${weekStart.getFullYear()}`;
        })();

    const nav = (dir) => {
        if (view === 'week') {
            const next = new Date(weekStart);
            next.setDate(next.getDate() + dir * 7);
            setWeekStart(next);
        } else {
            const next = new Date(monthCursor);
            next.setMonth(next.getMonth() + dir);
            setMonthCursor(next);
        }
    };
    const goToday = () => { setWeekStart(mondayOf(new Date())); setMonthCursor(new Date()); };

    /* ---------- event form ---------- */
    const openEventForm = (event = null, presetDate = null, presetHour = null) => {
        const form = collector({
            title: event?.title || '',
            date: event?.date || presetDate || isoDate(),
            type: event?.type || 'blue',
            startH: event ? Math.floor(event.start) : (presetHour ?? 9),
            startM: event ? Math.round((event.start % 1) * 60) : 0,
            endH: event ? Math.floor(event.end) : 10,
            endM: event ? Math.round((event.end % 1) * 60) : 0,
            attendees: event?.attendees || '',
            location: event?.location || '',
            description: event?.description || '',
        });
        modal.form({
            title: event ? `Edit "${event.title}"` : 'Create event',
            submitLabel: event ? 'Save changes' : 'Create event',
            children: (
                <>
                    <Field name="title" label="Title" required {...form.bind('title')} />
                    <div className="form-row">
                        <Field name="date" label="Date" type="date" required {...form.bind('date')} half />
                        <Field name="type" label="Type" type="select" required options={TYPE_OPTIONS} {...form.bind('type')} half />
                    </div>
                    <div className="form-row">
                        <Field name="startH" label="Starts (hour)" type="number" min={0} max={23} step={1} required hint="9 = 9 AM, 14 = 2 PM" {...form.bind('startH')} half />
                        <Field name="startM" label="Start minutes" type="number" min={0} max={59} step={15} {...form.bind('startM')} half />
                    </div>
                    <div className="form-row">
                        <Field name="endH" label="Ends (hour)" type="number" min={0} max={23} step={1} required {...form.bind('endH')} half />
                        <Field name="endM" label="End minutes" type="number" min={0} max={59} step={15} {...form.bind('endM')} half />
                    </div>
                    <Field name="attendees" label="Attendees" placeholder="SJ, MC" {...form.bind('attendees')} />
                    <Field name="location" label="Location" placeholder="HQ, room 2" {...form.bind('location')} />
                    <Field name="description" label="Description" type="textarea" {...form.bind('description')} />
                </>
            ),
            onSubmit: () => {
                const v = form.values;
                if (!v.title || !v.date) { Toast.error('Fill in the required fields'); return false; }
                const start = Number(v.startH) + Number(v.startM || 0) / 60;
                const end = Number(v.endH) + Number(v.endM || 0) / 60;
                if (end <= start) { Toast.error('End time must be after start time'); return false; }
                const conflict = events.find((e) => e.date === v.date && e.id !== event?.id && start < e.end && end > e.start);
                if (conflict) Toast.warning(`Overlaps "${conflict.title}" (${fmtHour(conflict.start)} – ${fmtHour(conflict.end)})`);
                const record = { ...v, start, end };
                if (event) {
                    Store.update('events', event.id, record);
                    Toast.success(`Event "${record.title}" updated`);
                } else {
                    Store.create('events', { ...record, id: Store.nextId('events', 'EVT') });
                    Toast.success(`Event "${record.title}" created`);
                }
                // jump the view to the event's week
                const dObj = new Date(v.date + 'T00:00:00');
                setWeekStart(mondayOf(dObj));
                setMonthCursor(dObj);
            },
        });
    };

    const viewEvent = (id) => {
        const ev = events.find((e) => e.id === id);
        if (!ev) return;
        const dateObj = new Date(ev.date + 'T00:00:00');
        modal.detail({
            title: ev.title,
            content: (
                <>
                    <DetailGrid>
                        <DetailItem label="Date"><span className="mono">{dateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span></DetailItem>
                        <DetailItem label="Time"><span className="mono">{fmtHour(ev.start)} – {fmtHour(ev.end)}</span></DetailItem>
                        <DetailItem label="Duration">{fmtDuration(ev.end - ev.start)}</DetailItem>
                        <DetailItem label="Attendees">{ev.attendees || '—'}</DetailItem>
                        <DetailItem label="Location">{ev.location || '—'}</DetailItem>
                    </DetailGrid>
                    {ev.description ? <><h3>Description</h3><p>{ev.description}</p></> : null}
                </>
            ),
            actions: [
                { label: 'Edit', primary: true, onClick: () => openEventForm(ev) },
                {
                    label: 'Delete', danger: true,
                    onClick: () => modal.confirm({
                        title: 'Delete event',
                        message: `Delete "${ev.title}"? This cannot be undone.`,
                        confirmLabel: 'Delete',
                        danger: true,
                        onConfirm: () => { if (Store.delete('events', ev.id)) Toast.success(`Event "${ev.title}" deleted`); },
                    }),
                },
            ],
        });
    };

    const addTask = (group) => {
        const form = collector({ label: '' });
        modal.form({
            title: `Add task to "${group}"`,
            submitLabel: 'Add task',
            children: <Field name="label" label="Task" required placeholder="What needs doing?" {...form.bind('label')} />,
            onSubmit: () => {
                if (!form.values.label) { Toast.error('Fill in the task'); return false; }
                Store.create('tasks', { id: Store.nextId('tasks', 'TSK'), label: form.values.label, group, done: false });
                Toast.success('Task added');
            },
        });
    };

    const toggleTask = (task) => Store.update('tasks', task.id, { done: !task.done });

    const delTask = (task) => modal.confirm({
        title: 'Delete task',
        message: 'Remove this task from the list?',
        confirmLabel: 'Remove',
        danger: true,
        onConfirm: () => { Store.delete('tasks', task.id); Toast.success('Task removed'); },
    });

    const weekEvents = useMemo(() => events
        .filter((e) => days.some((d) => isoDate(d) === e.date))
        .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start), [events, days]);

    const monthWeeks = useMemo(() => {
        const year = monthCursor.getFullYear();
        const month = monthCursor.getMonth();
        const start = mondayOf(new Date(year, month, 1));
        const weeks = [];
        for (let w = 0; w < 6; w++) {
            const row = [];
            for (let d = 0; d < 7; d++) {
                const date = new Date(start);
                date.setDate(start.getDate() + w * 7 + d);
                row.push(date);
            }
            weeks.push(row);
            if (row[6].getMonth() !== month && w >= 4) break;
        }
        return { weeks, year, month };
    }, [monthCursor]);

    return (
        <>
            <PageHeader
                title={today.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                description={`${events.length} events stored · ${events.filter((e) => e.date === isoDate()).length} today`}
            >
                <Btn variant="primary" icon="plus" onClick={() => openEventForm()}>Create event</Btn>
            </PageHeader>

            <div className="calendar-container">
                <div className="calendar-header">
                    <div className="calendar-nav">
                        <span className="calendar-title">{title}</span>
                        <Btn size="sm" ariaLabel="Previous period" onClick={() => nav(-1)}><Ic name="chevronLeft" width={16} height={16} /></Btn>
                        <Btn size="sm" onClick={goToday}>Today</Btn>
                        <Btn size="sm" ariaLabel="Next period" onClick={() => nav(1)}><Ic name="chevronRight" width={16} height={16} /></Btn>
                    </div>
                    <div className="calendar-views" id="calViews">
                        <button type="button" aria-pressed={view === 'week'} className={`filter-tab${view === 'week' ? ' active' : ''}`} onClick={() => setView('week')}>Week</button>
                        <button type="button" aria-pressed={view === 'month'} className={`filter-tab${view === 'month' ? ' active' : ''}`} onClick={() => setView('month')}>Month</button>
                    </div>
                </div>

                {view === 'week' ? (
                    <div className="calendar-grid-container">
                        <div className="calendar-sidebar">
                            <div>
                                <h3 className="calendar-sidebar-title">
                                    Agenda <span className="sidebar-sub">{days[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} week</span>
                                </h3>
                                <div className="calendar-events-list">
                                    {!weekEvents.length ? (
                                        <EmptyState title="No events this week" />
                                    ) : weekEvents.slice(0, 8).map((ev) => (
                                        <div className="event-list-item" key={ev.id} role="button" tabIndex={0} onClick={() => viewEvent(ev.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); viewEvent(ev.id); } }}>
                                            <div className="event-time">{fmtHour(ev.start).replace(' ', '')}</div>
                                            <div className="event-details">
                                                <div className="event-title">{ev.title}</div>
                                                <div className="event-meta">
                                                    <span>{new Date(ev.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' })} · {fmtHour(ev.start)} – {fmtHour(ev.end)}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="calendar-filters">
                                <h4 className="filter-title">
                                    Tasks <span className="sidebar-sub">{tasks.filter((t) => t.done).length}/{tasks.length} done</span>
                                </h4>
                                <div id="taskGroups">
                                    {TASK_GROUPS.map((groupName) => {
                                        const group = tasks.filter((t) => t.group === groupName);
                                        const done = group.filter((t) => t.done).length;
                                        return (
                                            <div className="task-group" key={groupName}>
                                                <div className="task-group-header">
                                                    <span className="task-dot" style={{ background: { 'This week': 'var(--positive)', 'Team tasks': 'var(--accent)', 'Books to read': 'var(--warning)' }[groupName] || 'var(--ink-3)' }} />
                                                    {groupName}
                                                    <span className="task-count">{done}/{group.length}</span>
                                                    <IconBtnX title={`Add task to ${groupName}`} onClick={() => addTask(groupName)} />
                                                </div>
                                                {group.map((item) => (
                                                    <div
                                                        className={`task-item${item.done ? ' done' : ''}`}
                                                        key={item.id}
                                                        role="checkbox"
                                                        aria-checked={item.done}
                                                        tabIndex={0}
                                                        onClick={() => toggleTask(item)}
                                                        onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggleTask(item); } }}
                                                    >
                                                        <span className="task-check"><Ic name="check" width={13} height={13} /></span>
                                                        <span className="task-label">{item.label}</span>
                                                        <button
                                                            type="button"
                                                            className="icon-btn task-del"
                                                            aria-label={`Delete task ${item.label}`}
                                                            style={{ width: 24, height: 24, marginLeft: 'auto' }}
                                                            onClick={(e) => { e.stopPropagation(); delTask(item); }}
                                                        >
                                                            <Ic name="close" width={13} height={13} />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        <div className="calendar-main">
                            <div className="week-head">
                                <div className="week-head-cell" />
                                {days.map((d) => {
                                    const isToday = isThisWeek && isSameDay(d, today);
                                    return (
                                        <div className={`week-head-cell${isToday ? ' today' : ''}`} key={d.toISOString()}>
                                            <span className="day-num">{String(d.getDate()).padStart(2, '0')}</span>
                                            {d.toLocaleDateString('en-US', { weekday: 'short' })}
                                        </div>
                                    );
                                })}
                            </div>
                            <div className="week-scroll">
                                <div className="week-grid">
                                    <div className="week-gutter">
                                        {HOURS.map((h) => <div className="gutter-cell" key={h}><span>{fmtHour(h)}</span></div>)}
                                    </div>
                                    {days.map((d) => {
                                        const dateIso = isoDate(d);
                                        const dayEvents = events.filter((e) => e.date === dateIso);
                                        const isToday = isThisWeek && isSameDay(d, today);
                                        return (
                                            <div className={`week-col${isToday ? ' today-col' : ''}`} key={dateIso}>
                                                {HOURS.map((h) => (
                                                    <div
                                                        className="week-cell"
                                                        key={h}
                                                        title={`Click to add an event at ${fmtHour(h)}`}
                                                        onClick={() => openEventForm(null, dateIso, h)}
                                                    />
                                                ))}
                                                {overlapSlots(dayEvents).map(({ e, col, cols }) => {
                                                    const start = Math.max(e.start, HOURS[0]);
                                                    const end = Math.min(e.end, HOURS[HOURS.length - 1] + 1);
                                                    const top = (start - HOURS[0]) * ROW_H;
                                                    const height = Math.max(28, (end - start) * ROW_H - 4);
                                                    const slot = `(100% - 8px) / ${cols}`;
                                                    return (
                                                        <div
                                                            className={`week-event ev-${e.type}`}
                                                            key={e.id}
                                                            style={{ top, height, left: `calc(4px + ${col} * ${slot})`, width: `calc(${slot}${cols > 1 ? ' - 2px' : ''})` }}
                                                            role="button"
                                                            tabIndex={0}
                                                            title={`${e.title}, ${fmtHour(e.start)} – ${fmtHour(e.end)}`}
                                                            onClick={(ev) => { ev.stopPropagation(); viewEvent(e.id); }}
                                                            onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.stopPropagation(); ev.preventDefault(); viewEvent(e.id); } }}
                                                        >
                                                            <span className="ev-title">{e.title}</span>
                                                            <span className="ev-time">{fmtHour(e.start)} – {fmtHour(e.end)}</span>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div style={{ padding: 20, overflowX: 'auto' }}>
                        <div style={{ minWidth: 640 }}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', borderBottom: '1px solid var(--line)' }}>
                                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                                    <div key={d} style={{ padding: 8, textAlign: 'center', fontSize: '12.5px', color: 'var(--ink-3)', fontWeight: 500 }}>{d}</div>
                                ))}
                            </div>
                            {monthWeeks.weeks.map((row, wi) => (
                                <div key={wi} style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', borderBottom: '1px solid var(--hairline)' }}>
                                    {row.map((date) => {
                                        const inMonth = date.getMonth() === monthWeeks.month;
                                        const isToday = isSameDay(date, today);
                                        const dayEvents = events.filter((e) => e.date === isoDate(date));
                                        return (
                                            <div
                                                key={date.toISOString()}
                                                style={{
                                                    minHeight: 96, padding: 6, borderLeft: '1px solid var(--hairline)',
                                                    opacity: inMonth ? 1 : 0.38,
                                                    background: isToday ? 'color-mix(in srgb, var(--accent-soft) 45%, var(--surface))' : undefined,
                                                }}
                                                data-month-day={isoDate(date)}
                                            >
                                                <div
                                                    style={{
                                                        fontFamily: 'var(--mono)', fontSize: 12, marginBottom: 4, cursor: 'pointer',
                                                        color: isToday ? 'var(--accent)' : 'var(--ink-3)',
                                                        fontWeight: isToday ? 600 : 400,
                                                    }}
                                                    onClick={() => openEventForm(null, isoDate(date), 9)}
                                                >
                                                    {date.getDate()}
                                                </div>
                                                {dayEvents.slice(0, 3).map((e) => (
                                                    <div
                                                        key={e.id}
                                                        className={`week-event ev-${e.type}`}
                                                        style={{ position: 'static', height: 'auto', marginBottom: 3, padding: '2px 6px', fontSize: 11, cursor: 'pointer' }}
                                                        onClick={(ev) => { ev.stopPropagation(); viewEvent(e.id); }}
                                                    >
                                                        <span className="ev-title" style={{ fontSize: 11 }}>{e.title}</span>
                                                    </div>
                                                ))}
                                                {dayEvents.length > 3 ? <div style={{ fontSize: 11, color: 'var(--ink-3)' }}>+{dayEvents.length - 3} more</div> : null}
                                            </div>
                                        );
                                    })}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

function IconBtnX({ title, onClick }) {
    return (
        <button type="button" className="icon-btn" title={title} aria-label={title} style={{ width: 24, height: 24, marginLeft: 4 }} onClick={onClick}>
            <Ic name="plus" width={12} height={12} />
        </button>
    );
}
