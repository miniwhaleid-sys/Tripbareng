'use client';

import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
  Palmtree,
  Share2,
  Plus,
  Pencil,
  CalendarDays,
  Wallet,
  Receipt,
  Images,
  Users,
  MapPin,
  Trash2,
  PiggyBank,
  ArrowLeftRight,
  Sparkles,
  Camera,
  CheckCircle2,
  Upload,
  X,
  Loader2,
  Download,
} from 'lucide-react';

interface Trip {
  id: string;
  slug: string;
  title: string;
  start_date: string;
  end_date: string;
  members: string[];
}

interface ItineraryItem {
  id: string;
  trip_id: string;
  day: number;
  time: string;
  title: string;
  location: string;
  category: string;
  est: number;
}

interface DepositItem {
  id: string;
  trip_id: string;
  sender: string;
  recipient: string;
  amount: number;
  note: string;
  date_label: string;
}

interface ExpenseItem {
  id: string;
  trip_id: string;
  title: string;
  amount: number;
  payer: string;
  type: string;
  participants: string[];
  shares: Record<string, any>;
  receipt_url: string | null;
  date_label: string;
}

interface GalleryItem {
  id: string;
  trip_id: string;
  title: string;
  tag: string;
  uploader: string;
  date_label: string;
  image_url: string;
}

interface SplitLineItem {
  id: string;
  name: string;
  qty: number;
  price: number;
  assignees: string[];
  mode?: 'equal' | 'ratio';
  weights?: Record<string, number>;
}

const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const CUTE_ICONS = [
  '🐻', '🐼', '🦊', '🦁', '🐯', '🐰',
  '🐶', '🐱', '🐨', '🐧', '🦉', '🐬',
  '🦄', '🐸', '🐵', '🦖', '🦋', '🐢',
  '🌻', '⭐', '🍀', '🍓', '🍕', '🏖️',
];

const formatRp = (num: number) => 'Rp ' + Math.round(Number(num) || 0).toLocaleString('id-ID');

const parseLocalDate = (iso: string) => {
  const parts = String(iso || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return new Date(2026, 11, 24);
  return new Date(parts[0], parts[1] - 1, parts[2]);
};

const formatTripDateRange = (startDate: string, endDate: string) => {
  const s = parseLocalDate(startDate);
  const e = parseLocalDate(endDate);
  if (s.getFullYear() === e.getFullYear() && s.getMonth() === e.getMonth()) {
    if (s.getDate() === e.getDate()) return `${s.getDate()} ${MONTHS_ID[s.getMonth()]} ${s.getFullYear()}`;
    return `${s.getDate()} – ${e.getDate()} ${MONTHS_ID[e.getMonth()]} ${e.getFullYear()}`;
  }
  if (s.getFullYear() === e.getFullYear()) {
    return `${s.getDate()} ${MONTHS_ID[s.getMonth()]} – ${e.getDate()} ${MONTHS_ID[e.getMonth()]} ${e.getFullYear()}`;
  }
  return `${s.getDate()} ${MONTHS_ID[s.getMonth()]} ${s.getFullYear()} – ${e.getDate()} ${MONTHS_ID[e.getMonth()]} ${e.getFullYear()}`;
};

export default function TripApp() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const slugParam = searchParams.get('trip');
  const [domainLock, setDomainLock] = useState<'bandung' | 'java' | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const host = window.location.hostname.toLowerCase();
    if (host.includes('bandung')) setDomainLock('bandung');
    else if (host.includes('java')) setDomainLock('java');
    else setDomainLock(null);
  }, []);

  const [trips, setTrips] = useState<Trip[]>([]);
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null);
  const [itinerary, setItinerary] = useState<ItineraryItem[]>([]);
  const [deposits, setDeposits] = useState<DepositItem[]>([]);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<'itinerary' | 'expenses' | 'splitter' | 'gallery'>('itinerary');
  const [dayFilter, setDayFilter] = useState<string>('all');
  const [galleryFilter, setGalleryFilter] = useState<string>('all');
  const [toast, setToast] = useState<{ msg: string; error?: boolean } | null>(null);
  const [lightbox, setLightbox] = useState<{ title: string; url: string } | null>(null);

  // Header & New Trip States
  const [editingTrip, setEditingTrip] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [newMember, setNewMember] = useState('');

  const [showNewTripModal, setShowNewTripModal] = useState(false);
  const [newTripName, setNewTripName] = useState('');
  const [newTripStart, setNewTripStart] = useState('2027-01-10');
  const [newTripEnd, setNewTripEnd] = useState('2027-01-12');
  const [newTripMembers, setNewTripMembers] = useState('Andi, Budi, Cici');

  // Forms
  const [showItinForm, setShowItinForm] = useState(false);
  const [itinDay, setItinDay] = useState('1');
  const [itinTime, setItinTime] = useState('10:00');
  const [itinTitle, setItinTitle] = useState('');
  const [itinLocation, setItinLocation] = useState('');
  const [itinCategory, setItinCategory] = useState('Wisata');
  const [itinEst, setItinEst] = useState('0');

  const [showDepForm, setShowDepForm] = useState(false);
  const [depFrom, setDepFrom] = useState('');
  const [depTo, setDepTo] = useState('');
  const [depAmount, setDepAmount] = useState('');
  const [depNote, setDepNote] = useState('');

  const [showExpForm, setShowExpForm] = useState(false);
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expPayer, setExpPayer] = useState('');
  const [expParticipants, setExpParticipants] = useState<string[]>([]);
  const [expReceiptFile, setExpReceiptFile] = useState<File | null>(null);
  const [expSplitMode, setExpSplitMode] = useState<'equal' | 'ratio' | 'exact'>('equal');
  const [expRatios, setExpRatios] = useState<Record<string, string>>({});
  const [expExact, setExpExact] = useState<Record<string, string>>({});

  // Splitter
  const [splitMerchant, setSplitMerchant] = useState('Makan Bersama');
  const [splitPayer, setSplitPayer] = useState('');
  const [splitTax, setSplitTax] = useState(0);
  const [splitService, setSplitService] = useState(0);
  const [splitItems, setSplitItems] = useState<SplitLineItem[]>([]);
  const [splitReceiptFile, setSplitReceiptFile] = useState<File | null>(null);
  const [splitReceiptPreview, setSplitReceiptPreview] = useState<string | null>(null);
  const [scanningReceipt, setScanningReceipt] = useState(false);
  const [editingSplitId, setEditingSplitId] = useState<string | null>(null);
  const [memberAvatars, setMemberAvatars] = useState<Record<string, string>>({});
  const [avatarPickerMember, setAvatarPickerMember] = useState<string | null>(null);
  const [viewingExpense, setViewingExpense] = useState<ExpenseItem | null>(null);

  useEffect(() => {
    if (!activeTrip) return;
    try {
      const saved = localStorage.getItem(`tripbareng_avatars_${activeTrip.slug}`);
      if (saved) setMemberAvatars(JSON.parse(saved));
      else setMemberAvatars({});
    } catch {
      setMemberAvatars({});
    }
  }, [activeTrip]);

  const setMemberAvatar = (member: string, icon: string) => {
    if (!activeTrip) return;
    setMemberAvatars((prev) => {
      const next = { ...prev };
      if (icon) next[member] = icon;
      else delete next[member];
      try {
        localStorage.setItem(`tripbareng_avatars_${activeTrip.slug}`, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    setAvatarPickerMember(null);
  };

  const renderMemberLabel = (m: string) => (memberAvatars[m] ? `${memberAvatars[m]} ${m}` : m);

  // Gallery upload
  const [galleryTag, setGalleryTag] = useState('Foto Liburan');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Custom in-app numeric keypad (prevents mobile keyboard jump/zoom)
  const [keypad, setKeypad] = useState<{
    label: string;
    value: string;
    mode: 'currency' | 'percent' | 'qty' | 'ratio';
    onApply: (val: string) => void;
  } | null>(null);

  // Edit saved expense modal
  const [editingExpense, setEditingExpense] = useState<{
    id: string;
    title: string;
    amount: string;
    payer: string;
    type: string;
    participants: string[];
    shares: Record<string, any>;
    ratios: Record<string, string>;
    exact: Record<string, string>;
  } | null>(null);

  // Auto-focus newly added split menu item
  const [focusItemId, setFocusItemId] = useState<string | null>(null);

  const openKeypad = (
    label: string,
    initialValue: string | number,
    mode: 'currency' | 'percent' | 'qty' | 'ratio',
    onApply: (val: string) => void
  ) => {
    const raw = String(initialValue ?? '').trim();
    const cleaned = raw === '0' ? '' : raw;
    setKeypad({ label, value: cleaned, mode, onApply });
  };

  const commitKeypad = (nextValue?: string) => {
    if (!keypad) return;
    const raw = (nextValue ?? keypad.value).trim();
    if (keypad.mode === 'qty') {
      const n = Math.max(1, parseInt(raw || '1', 10) || 1);
      keypad.onApply(String(n));
    } else if (keypad.mode === 'ratio') {
      const n = Math.max(0, parseFloat(raw || '0') || 0);
      keypad.onApply(String(n));
    } else if (keypad.mode === 'percent') {
      const n = Math.max(0, Math.min(100, parseFloat(raw || '0') || 0));
      keypad.onApply(String(n));
    } else {
      const n = Math.max(0, parseInt(raw.replace(/\D/g, '') || '0', 10) || 0);
      keypad.onApply(n === 0 ? '' : String(n));
    }
    setKeypad(null);
  };

  useEffect(() => {
    if (!focusItemId) return;
    const timer = setTimeout(() => {
      const el = document.getElementById(`split-name-${focusItemId}`) as HTMLInputElement | null;
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus();
      }
      setFocusItemId(null);
    }, 60);
    return () => clearTimeout(timer);
  }, [focusItemId]);

  const addSplitMenuItem = () => {
    if (!activeTrip) return;
    const id = `m_${Date.now()}`;
    const zeroWeights: Record<string, number> = {};
    activeTrip.members.forEach((m) => { zeroWeights[m] = 0; });
    setSplitItems((prev) => [
      ...prev,
      { id, name: '', qty: 1, price: 0, assignees: [...activeTrip.members], mode: 'ratio', weights: zeroWeights },
    ]);
    setFocusItemId(id);
  };

  const pressKeypad = (key: string) => {
    if (!keypad) return;
    setKeypad((prev) => {
      if (!prev) return null;
      let cur = prev.value;
      if (key === 'C') return { ...prev, value: '' };
      if (key === 'BS') return { ...prev, value: cur.slice(0, -1) };
      if (key === '.') {
        if ((prev.mode !== 'percent' && prev.mode !== 'ratio') || cur.includes('.')) return prev;
        return { ...prev, value: cur === '' ? '0.' : cur + '.' };
      }
      if (key === '000') {
        if (prev.mode !== 'currency') return prev;
        if (cur === '' || cur === '0') return prev;
        return { ...prev, value: (cur + '000').slice(0, 12) };
      }
      // Digit 0-9
      if (cur === '0' && key !== '.') cur = '';
      if (prev.mode === 'percent') {
        const next = cur + key;
        if (next.length > 6) return prev;
        if (parseFloat(next) > 100) return { ...prev, value: '100' };
        return { ...prev, value: next };
      }
      if (prev.mode === 'qty') {
        const next = cur + key;
        if (next.length > 4) return prev;
        return { ...prev, value: next };
      }
      const next = (cur + key).slice(0, 12);
      return { ...prev, value: next };
    });
  };

  const notify = (msg: string, error = false) => {
    setToast({ msg, error });
    setTimeout(() => setToast(null), 3000);
  };

  const loadTripDetails = useCallback(async (tripId: string) => {
    const [itRes, dpRes, exRes, glRes] = await Promise.all([
      supabase.from('itinerary').select('*').eq('trip_id', tripId).order('day', { ascending: true }).order('time', { ascending: true }),
      supabase.from('deposits').select('*').eq('trip_id', tripId).order('created_at', { ascending: false }),
      supabase.from('expenses').select('*').eq('trip_id', tripId).order('created_at', { ascending: false }),
      supabase.from('gallery').select('*').eq('trip_id', tripId).order('created_at', { ascending: false }),
    ]);
    if (itRes.data) setItinerary(itRes.data);
    if (dpRes.data) setDeposits(dpRes.data);
    if (exRes.data) setExpenses(exRes.data);
    if (glRes.data) setGallery(glRes.data);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const { data: tripRows } = await supabase.from('trips').select('*').order('created_at', { ascending: true });
    const list = (tripRows || []) as Trip[];
    setTrips(list);

    let selected: Trip | null = null;
    const host = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
    const lockedKey = host.includes('bandung') ? 'bandung' : host.includes('java') ? 'java' : null;

    if (lockedKey && list.length > 0) {
      selected = list.find((t) => t.slug.toLowerCase().includes(lockedKey) || t.title.toLowerCase().includes(lockedKey)) || null;
    } else if (slugParam) {
      selected = list.find((t) => t.slug === slugParam) || null;
    }
    if (!selected && list.length > 0) {
      selected = list[0];
    }
    setActiveTrip(selected);

    if (selected) {
      const members = selected.members || [];
      setExpPayer(members[0] || '');
      setExpParticipants(members);
      setSplitPayer(members[0] || '');
      setDepFrom(members[1] || members[0] || '');
      setDepTo(members[0] || '');
      await loadTripDetails(selected.id);
    }
    setLoading(false);
  }, [slugParam, loadTripDetails]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Realtime sync
  useEffect(() => {
    if (!activeTrip) return;
    const channel = supabase
      .channel(`trip-${activeTrip.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'itinerary', filter: `trip_id=eq.${activeTrip.id}` }, () => loadTripDetails(activeTrip.id))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'deposits', filter: `trip_id=eq.${activeTrip.id}` }, () => loadTripDetails(activeTrip.id))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses', filter: `trip_id=eq.${activeTrip.id}` }, () => loadTripDetails(activeTrip.id))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'gallery', filter: `trip_id=eq.${activeTrip.id}` }, () => loadTripDetails(activeTrip.id))
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeTrip, loadTripDetails]);

  const tripDays = useMemo(() => {
    if (!activeTrip) return [];
    const start = parseLocalDate(activeTrip.start_date);
    const end = parseLocalDate(activeTrip.end_date);
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const days: { key: string; shortDate: string; label: string; isoDate: string; isPast: boolean; isToday: boolean }[] = [];
    const cur = new Date(start);
    let count = 0;
    while (cur <= end && count < 31) {
      count++;
      const isoDate = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
      days.push({
        key: String(count),
        shortDate: `${cur.getDate()} ${MONTHS_ID[cur.getMonth()]}`,
        label: `Hari ${count} (${cur.getDate()} ${MONTHS_ID[cur.getMonth()]})`,
        isoDate,
        isPast: isoDate < todayIso,
        isToday: isoDate === todayIso,
      });
      cur.setDate(cur.getDate() + 1);
    }
    return days;
  }, [activeTrip]);

  const balances = useMemo(() => {
    const members = activeTrip?.members || [];
    const paid: Record<string, number> = {};
    const owed: Record<string, number> = {};
    const depSent: Record<string, number> = {};
    const depHeld: Record<string, number> = {};
    members.forEach((m) => { paid[m] = 0; owed[m] = 0; depSent[m] = 0; depHeld[m] = 0; });

    expenses.forEach((ex) => {
      if (paid[ex.payer] !== undefined) paid[ex.payer] += Number(ex.amount) || 0;
      if (ex.shares) {
        Object.entries(ex.shares).forEach(([p, share]) => {
          if (owed[p] !== undefined) owed[p] += Number(share) || 0;
        });
      }
    });

    deposits.forEach((dp) => {
      const amt = Number(dp.amount) || 0;
      if (depSent[dp.sender] !== undefined) depSent[dp.sender] += amt;
      if (depHeld[dp.recipient] !== undefined) depHeld[dp.recipient] += amt;
    });

    const net: Record<string, number> = {};
    members.forEach((m) => {
      net[m] = Math.round((paid[m] || 0) + (depSent[m] || 0) - (depHeld[m] || 0) - (owed[m] || 0));
    });

    const debtors: { name: string; amount: number }[] = [];
    const creditors: { name: string; amount: number }[] = [];
    Object.entries(net).forEach(([name, amount]) => {
      if (amount < -100) debtors.push({ name, amount: -amount });
      else if (amount > 100) creditors.push({ name, amount });
    });
    debtors.sort((a, b) => b.amount - a.amount);
    creditors.sort((a, b) => b.amount - a.amount);

    const settlements: { from: string; to: string; amount: number }[] = [];
    let i = 0;
    let j = 0;
    while (i < debtors.length && j < creditors.length) {
      const transfer = Math.min(debtors[i].amount, creditors[j].amount);
      if (transfer > 0) settlements.push({ from: debtors[i].name, to: creditors[j].name, amount: transfer });
      debtors[i].amount -= transfer;
      creditors[j].amount -= transfer;
      if (debtors[i].amount <= 100) i++;
      if (creditors[j].amount <= 100) j++;
    }

    return { paid, owed, depSent, depHeld, net, settlements };
  }, [activeTrip, expenses, deposits]);

  const splitTotals = useMemo(() => {
    const members = activeTrip?.members || [];
    let subtotal = 0;
    let unassigned = 0;
    const personSub: Record<string, number> = {};
    members.forEach((m) => { personSub[m] = 0; });

    splitItems.forEach((item) => {
      const line = (Number(item.price) || 0) * (Number(item.qty) || 1);
      subtotal += line;
      if (item.mode === 'ratio' && item.weights) {
        const entries = members
          .map((m) => ({ m, w: Math.max(0, Number(item.weights?.[m]) || 0) }))
          .filter((x) => x.w > 0);
        const totalW = entries.reduce((s, x) => s + x.w, 0);
        if (totalW <= 0) unassigned += line;
        else {
          entries.forEach(({ m, w }) => {
            personSub[m] += (w / totalW) * line;
          });
        }
      } else {
        const valid = item.assignees.filter((a) => members.includes(a));
        if (valid.length === 0) unassigned += line;
        else {
          const share = line / valid.length;
          valid.forEach((a) => { personSub[a] += share; });
        }
      }
    });

    const taxAmount = subtotal * ((Number(splitTax) || 0) / 100);
    const serviceAmount = subtotal * ((Number(splitService) || 0) / 100);
    const grandTotal = subtotal + taxAmount + serviceAmount;

    const personFinal: Record<string, { sub: number; extra: number; total: number }> = {};
    members.forEach((m) => {
      const sub = personSub[m];
      const extra = sub * (((Number(splitTax) || 0) + (Number(splitService) || 0)) / 100);
      personFinal[m] = { sub, extra, total: sub + extra };
    });

    return { subtotal, taxAmount, serviceAmount, grandTotal, unassigned, personFinal };
  }, [activeTrip, splitItems, splitTax, splitService]);

  const uploadToStorage = async (file: File): Promise<string | null> => {
    if (!activeTrip) return null;
    const ext = file.name.split('.').pop() || 'jpg';
    const filePath = `${activeTrip.id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const { error } = await supabase.storage.from('receipts').upload(filePath, file);
    if (error) {
      notify('Gagal mengunggah gambar: ' + error.message, true);
      return null;
    }
    const { data } = supabase.storage.from('receipts').getPublicUrl(filePath);
    return data.publicUrl;
  };

  // Actions
  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    const members = newTripMembers.split(',').map((s) => s.trim()).filter(Boolean);
    if (!newTripName.trim() || members.length < 2) {
      notify('Isi nama trip dan minimal 2 anggota', true);
      return;
    }
    const slug = newTripName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 18) + '-' + Math.random().toString(36).slice(2, 6);
    const { data, error } = await supabase
      .from('trips')
      .insert([{ title: newTripName.trim(), slug, start_date: newTripStart, end_date: newTripEnd, members }])
      .select()
      .single();
    if (error || !data) {
      notify('Gagal membuat trip: ' + (error?.message || ''), true);
      return;
    }
    setShowNewTripModal(false);
    setNewTripName('');
    router.push(`/?trip=${data.slug}`);
    notify(`Trip "${data.title}" berhasil dibuat!`);
  };

  const handleSaveTripEdit = async () => {
    if (!activeTrip || !editTitle.trim()) return;
    const { error } = await supabase
      .from('trips')
      .update({ title: editTitle.trim(), start_date: editStart, end_date: editEnd })
      .eq('id', activeTrip.id);
    if (error) {
      notify('Gagal memperbarui trip', true);
      return;
    }
    setEditingTrip(false);
    await loadAll();
    notify('Nama & tanggal trip diperbarui');
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrip || !newMember.trim()) return;
    if (activeTrip.members.includes(newMember.trim())) {
      notify('Nama anggota sudah ada', true);
      return;
    }
    const updated = [...activeTrip.members, newMember.trim()];
    await supabase.from('trips').update({ members: updated }).eq('id', activeTrip.id);
    setNewMember('');
    await loadAll();
    notify(`${newMember.trim()} ditambahkan`);
  };

  const handleRemoveMember = async (name: string) => {
    if (!activeTrip || activeTrip.members.length <= 2) {
      notify('Minimal harus ada 2 anggota', true);
      return;
    }
    const updated = activeTrip.members.filter((m) => m !== name);
    await supabase.from('trips').update({ members: updated }).eq('id', activeTrip.id);
    await loadAll();
  };

  const handleAddItinerary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrip || !itinTitle.trim()) return;
    await supabase.from('itinerary').insert([
      {
        trip_id: activeTrip.id,
        day: Number(itinDay),
        time: itinTime,
        title: itinTitle.trim(),
        location: itinLocation.trim(),
        category: itinCategory,
        est: Number(itinEst) || 0,
      },
    ]);
    setItinTitle('');
    setItinLocation('');
    setItinEst('0');
    setShowItinForm(false);
    await loadTripDetails(activeTrip.id);
    notify('Aktivitas ditambahkan');
  };

  const handleAddDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrip || depFrom === depTo || Number(depAmount) <= 0) {
      notify('Periksa pengirim, penerima, dan nominal deposit', true);
      return;
    }
    await supabase.from('deposits').insert([
      {
        trip_id: activeTrip.id,
        sender: depFrom,
        recipient: depTo,
        amount: Number(depAmount),
        note: depNote.trim() || 'Setoran Deposit',
        date_label: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
      },
    ]);
    setDepAmount('');
    setDepNote('');
    setShowDepForm(false);
    await loadTripDetails(activeTrip.id);
    notify('Deposit dicatat');
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrip || !expTitle.trim() || Number(expAmount) <= 0) {
      notify('Lengkapi keperluan dan nominal terlebih dahulu', true);
      return;
    }
    const amt = Math.round(Number(expAmount));
    const shares: Record<string, any> = {};
    let savedParticipants: string[] = [];

    if (expSplitMode === 'equal') {
      if (expParticipants.length === 0) {
        notify('Pilih minimal 1 peserta', true);
        return;
      }
      const perHead = Math.round(amt / expParticipants.length);
      let running = 0;
      expParticipants.forEach((p, idx) => {
        if (idx === expParticipants.length - 1) {
          shares[p] = Math.max(0, amt - running);
        } else {
          shares[p] = perHead;
          running += perHead;
        }
      });
      savedParticipants = [...expParticipants];
    } else if (expSplitMode === 'ratio') {
      const activeEntries = activeTrip.members
        .map((m) => ({ m, r: Math.max(0, parseFloat(expRatios[m] || '0') || 0) }))
        .filter((x) => x.r > 0);
      const totalRatio = activeEntries.reduce((s, x) => s + x.r, 0);
      if (totalRatio <= 0) {
        notify('Isi minimal 1 porsi/tiket/kamar lebih dari 0', true);
        return;
      }
      let running = 0;
      activeEntries.forEach(({ m, r }, idx) => {
        if (idx === activeEntries.length - 1) {
          shares[m] = Math.max(0, amt - running);
        } else {
          const val = Math.round((r / totalRatio) * amt);
          shares[m] = val;
          running += val;
        }
      });
      savedParticipants = activeEntries.map((x) => x.m);
      shares._splitMeta = { mode: 'ratio', ratios: expRatios };
    } else {
      const activeEntries = activeTrip.members
        .map((m) => ({ m, v: Math.max(0, Math.round(Number(expExact[m] || '0') || 0)) }))
        .filter((x) => x.v > 0);
      const sumExact = activeEntries.reduce((s, x) => s + x.v, 0);
      if (sumExact !== amt) {
        notify(`Total pembagian (${formatRp(sumExact)}) belum sama dengan Total (${formatRp(amt)})`, true);
        return;
      }
      activeEntries.forEach(({ m, v }) => { shares[m] = v; });
      savedParticipants = activeEntries.map((x) => x.m);
      shares._splitMeta = { mode: 'exact', exact: expExact };
    }

    let receiptUrl: string | null = null;
    if (expReceiptFile) {
      receiptUrl = await uploadToStorage(expReceiptFile);
      if (receiptUrl) {
        await supabase.from('gallery').insert([
          {
            trip_id: activeTrip.id,
            title: `Struk: ${expTitle.trim()}`,
            tag: 'Struk Belanja',
            uploader: expPayer,
            date_label: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
            image_url: receiptUrl,
          },
        ]);
      }
    }

    await supabase.from('expenses').insert([
      {
        trip_id: activeTrip.id,
        title: expTitle.trim(),
        amount: amt,
        payer: expPayer,
        type: expSplitMode,
        participants: savedParticipants,
        shares,
        receipt_url: receiptUrl,
        date_label: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
      },
    ]);

    setExpTitle('');
    setExpAmount('');
    setExpSplitMode('equal');
    setExpRatios({});
    setExpExact({});
    setExpReceiptFile(null);
    setShowExpForm(false);
    await loadTripDetails(activeTrip.id);
    notify('Pengeluaran disimpan');
  };

  const handleReceiptScan = async (file: File) => {
    setSplitReceiptFile(file);
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const dataUrl = String(ev.target?.result || '');
      setSplitReceiptPreview(dataUrl);
      const base64 = dataUrl.split(',')[1];
      setScanningReceipt(true);
      try {
        const res = await fetch('/api/scan-receipt', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: base64, mimeType: file.type }),
        });
        const data = await res.json();
        if (!res.ok) {
          notify(data.error || 'Gagal membaca struk', true);
        } else {
          if (data.merchant) setSplitMerchant(data.merchant);
          if (typeof data.taxPct === 'number') setSplitTax(data.taxPct);
          if (typeof data.servicePct === 'number') setSplitService(data.servicePct);
          if (Array.isArray(data.items)) {
            setSplitItems(
              data.items.map((it: { name?: string; qty?: number; price?: number }, idx: number) => ({
                id: `scan_${Date.now()}_${idx}`,
                name: it.name || 'Item',
                qty: Number(it.qty) || 1,
                price: Number(it.price) || 0,
                assignees: [],
              }))
            );
          }
          notify('Struk berhasil dibaca AI!');
        }
      } catch {
        notify('Gagal terhubung ke layanan scan struk', true);
      } finally {
        setScanningReceipt(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSplitExpense = async () => {
    if (!activeTrip) return;
    if (splitTotals.grandTotal <= 0 || splitTotals.unassigned > 0) {
      notify('Pastikan semua item sudah dipilih pemesannya', true);
      return;
    }
    let receiptUrl: string | null = null;
    if (splitReceiptFile) {
      receiptUrl = await uploadToStorage(splitReceiptFile);
      if (receiptUrl) {
        await supabase.from('gallery').insert([
          {
            trip_id: activeTrip.id,
            title: `Struk: ${splitMerchant}`,
            tag: 'Struk Belanja',
            uploader: splitPayer,
            date_label: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
            image_url: receiptUrl,
          },
        ]);
      }
    }
    const shares: Record<string, any> = {};
    activeTrip.members.forEach((m) => {
      shares[m] = Math.round(splitTotals.personFinal[m]?.total || 0);
    });
    shares._splitMeta = {
      items: splitItems,
      taxPct: splitTax,
      servicePct: splitService,
    };

    if (editingSplitId) {
      const updatePayload: Record<string, any> = {
        title: splitMerchant.trim() || 'Struk Makan Bersama',
        amount: Math.round(splitTotals.grandTotal),
        payer: splitPayer,
        type: 'itemized',
        participants: activeTrip.members,
        shares,
      };
      if (receiptUrl) updatePayload.receipt_url = receiptUrl;
      await supabase.from('expenses').update(updatePayload).eq('id', editingSplitId);
      setEditingSplitId(null);
      setSplitItems([]);
      setSplitReceiptFile(null);
      setSplitReceiptPreview(null);
      setActiveTab('expenses');
      await loadTripDetails(activeTrip.id);
      notify('Rincian split bill berhasil diperbarui!');
      return;
    }

    await supabase.from('expenses').insert([
      {
        trip_id: activeTrip.id,
        title: splitMerchant.trim() || 'Struk Makan Bersama',
        amount: Math.round(splitTotals.grandTotal),
        payer: splitPayer,
        type: 'itemized',
        participants: activeTrip.members,
        shares,
        receipt_url: receiptUrl,
        date_label: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
      },
    ]);
    setSplitItems([]);
    setSplitReceiptFile(null);
    setSplitReceiptPreview(null);
    setActiveTab('expenses');
    await loadTripDetails(activeTrip.id);
    notify('Struk masuk ke pengeluaran & saldo diperbarui!');
  };

  const handleExportExcel = () => {
    if (!activeTrip) return;
    const esc = (v: unknown) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const cellStr = (v: unknown, style = '') =>
      `<Cell${style ? ` ss:StyleID="${style}"` : ''}><Data ss:Type="String">${esc(v)}</Data></Cell>`;
    const cellNum = (v: unknown, style = 'num') =>
      `<Cell ss:StyleID="${style}"><Data ss:Type="Number">${Math.round(Number(v) || 0)}</Data></Cell>`;
    const row = (cells: string[]) => `<Row>${cells.join('')}</Row>`;

    const members = activeTrip.members;

    // Sheet 1: Ringkasan & Pelunasan
    const s1Rows: string[] = [
      row([cellStr(activeTrip.title, 'title')]),
      row([cellStr(`Periode: ${formatTripDateRange(activeTrip.start_date, activeTrip.end_date)}`)]),
      row([cellStr(`Total Pengeluaran`), cellNum(expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0), 'numBold')]),
      row([]),
      row([
        cellStr('Nama', 'hdr'),
        cellStr('Total Bayar (Rp)', 'hdr'),
        cellStr('Deposit Disetor (Rp)', 'hdr'),
        cellStr('Deposit Dititip (Rp)', 'hdr'),
        cellStr('Total Beban (Rp)', 'hdr'),
        cellStr('Saldo Bersih (Rp)', 'hdr'),
      ]),
      ...members.map((m) =>
        row([
          cellStr(m),
          cellNum(balances.paid[m] || 0),
          cellNum(balances.depSent[m] || 0),
          cellNum(balances.depHeld[m] || 0),
          cellNum(balances.owed[m] || 0),
          cellNum(balances.net[m] || 0, 'numBold'),
        ])
      ),
      row([]),
      row([cellStr('Rekomendasi Transfer Pelunasan', 'title')]),
      row([cellStr('Dari', 'hdr'), cellStr('Ke', 'hdr'), cellStr('Nominal (Rp)', 'hdr')]),
      ...(balances.settlements.length > 0
        ? balances.settlements.map((st) => row([cellStr(st.from), cellStr(st.to), cellNum(st.amount, 'numBold')]))
        : [row([cellStr('Semua sudah lunas')])]),
    ];

    // Sheet 2: Itinerary
    const s2Rows: string[] = [
      row([
        cellStr('Hari', 'hdr'),
        cellStr('Tanggal', 'hdr'),
        cellStr('Jam', 'hdr'),
        cellStr('Aktivitas', 'hdr'),
        cellStr('Lokasi', 'hdr'),
        cellStr('Kategori', 'hdr'),
        cellStr('Estimasi (Rp)', 'hdr'),
      ]),
      ...itinerary.map((item) => {
        const dMeta = tripDays.find((d) => d.key === String(item.day));
        return row([
          cellStr(`Hari ${item.day}`),
          cellStr(dMeta ? dMeta.shortDate : '-'),
          cellStr(item.time),
          cellStr(item.title),
          cellStr(item.location || '-'),
          cellStr(item.category),
          cellNum(item.est || 0),
        ]);
      }),
    ];

    // Sheet 3: Pengeluaran
    const s3Rows: string[] = [
      row([
        cellStr('Tanggal', 'hdr'),
        cellStr('Keperluan', 'hdr'),
        cellStr('Dibayar Oleh', 'hdr'),
        cellStr('Tipe Pembagian', 'hdr'),
        cellStr('Total (Rp)', 'hdr'),
        ...members.map((m) => cellStr(`Porsi ${m} (Rp)`, 'hdr')),
      ]),
      ...expenses.map((ex) => {
        const typeLabel =
          ex.type === 'itemized'
            ? 'Split Per Item'
            : ex.type === 'ratio'
            ? 'Porsi / Tiket'
            : ex.type === 'exact'
            ? 'Nominal Manual'
            : 'Bagi Rata';
        return row([
          cellStr(ex.date_label),
          cellStr(ex.title),
          cellStr(ex.payer),
          cellStr(typeLabel),
          cellNum(ex.amount || 0, 'numBold'),
          ...members.map((m) => cellNum(ex.shares?.[m] || 0)),
        ]);
      }),
    ];

    // Sheet 4: Deposit Kas
    const s4Rows: string[] = [
      row([
        cellStr('Tanggal', 'hdr'),
        cellStr('Pengirim', 'hdr'),
        cellStr('Dititip Ke', 'hdr'),
        cellStr('Nominal (Rp)', 'hdr'),
        cellStr('Catatan', 'hdr'),
      ]),
      ...deposits.map((dp) =>
        row([
          cellStr(dp.date_label),
          cellStr(dp.sender),
          cellStr(dp.recipient),
          cellNum(dp.amount || 0),
          cellStr(dp.note || '-'),
        ])
      ),
    ];

    const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="title"><Font ss:Bold="1" ss:Size="13" ss:Color="#065F46"/></Style>
    <Style ss:ID="hdr">
      <Font ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#059669" ss:Pattern="Solid"/>
    </Style>
    <Style ss:ID="num"><NumberFormat ss:Format="#,##0"/></Style>
    <Style ss:ID="numBold"><Font ss:Bold="1"/><NumberFormat ss:Format="#,##0"/></Style>
  </Styles>
  <Worksheet ss:Name="Ringkasan &amp; Pelunasan"><Table>${s1Rows.join('')}</Table></Worksheet>
  <Worksheet ss:Name="Itinerary"><Table>${s2Rows.join('')}</Table></Worksheet>
  <Worksheet ss:Name="Pengeluaran"><Table>${s3Rows.join('')}</Table></Worksheet>
  <Worksheet ss:Name="Deposit Kas"><Table>${s4Rows.join('')}</Table></Worksheet>
</Workbook>`;

    const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = activeTrip.title.replace(/[^a-zA-Z0-9_-]+/g, '_');
    a.href = url;
    a.download = `${safeName}.xls`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify('File Excel berhasil diunduh!');
  };

  const openSplitForReedit = (exp: {
    id: string;
    title: string;
    payer: string;
    shares: Record<string, any>;
  }) => {
    if (!activeTrip) return;
    const meta = exp.shares?._splitMeta;
    setEditingSplitId(exp.id);
    setSplitMerchant(exp.title || 'Makan Bersama');
    setSplitPayer(exp.payer || activeTrip.members[0] || '');
    if (meta && Array.isArray(meta.items) && meta.items.length > 0) {
      setSplitTax(typeof meta.taxPct === 'number' ? meta.taxPct : 0);
      setSplitService(typeof meta.servicePct === 'number' ? meta.servicePct : 0);
      setSplitItems(meta.items);
      notify('Data split bill dimuat. Silakan ubah lalu simpan kembali.');
    } else {
      setSplitTax(0);
      setSplitService(0);
      setSplitItems([]);
      notify('Pesanan lama belum menyimpan rincian menu. Silakan isi ulang lalu simpan.');
    }
    setSplitReceiptFile(null);
    setSplitReceiptPreview(null);
    setEditingExpense(null);
    setActiveTab('splitter');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrip || !editingExpense) return;
    const total = Math.max(0, Number(editingExpense.amount) || 0);
    if (!editingExpense.title.trim() || total <= 0) {
      notify('Isi nama pesanan dan nominal lebih dari 0', true);
      return;
    }
    const parts = editingExpense.participants.length > 0 ? editingExpense.participants : [...activeTrip.members];
    let nextShares: Record<string, number> = {};
    if (editingExpense.type === 'itemized') {
      const rawShares = editingExpense.shares || {};
      const memberKeys = Object.keys(rawShares).filter((k) => k !== '_splitMeta');
      const prevSum = memberKeys.reduce((a, k) => a + (Number(rawShares[k]) || 0), 0);
      if (prevSum > 0) {
        let running = 0;
        memberKeys.forEach((k, idx) => {
          if (idx === memberKeys.length - 1) {
            nextShares[k] = Math.max(0, Math.round(total - running));
          } else {
            const val = Math.round(((Number(rawShares[k]) || 0) / prevSum) * total);
            nextShares[k] = val;
            running += val;
          }
        });
      } else {
        const each = Math.round(total / parts.length);
        parts.forEach((m) => { nextShares[m] = each; });
      }
      if (rawShares._splitMeta) {
        (nextShares as Record<string, any>)._splitMeta = rawShares._splitMeta;
      }
    } else if (editingExpense.type === 'ratio') {
      const activeEntries = activeTrip.members
        .map((m) => ({ m, r: Math.max(0, parseFloat(editingExpense.ratios[m] || '0') || 0) }))
        .filter((x) => x.r > 0);
      const totalRatio = activeEntries.reduce((s, x) => s + x.r, 0);
      if (totalRatio <= 0) {
        notify('Isi minimal 1 porsi/tiket/kamar lebih dari 0', true);
        return;
      }
      let running = 0;
      activeEntries.forEach(({ m, r }, idx) => {
        if (idx === activeEntries.length - 1) {
          nextShares[m] = Math.max(0, Math.round(total - running));
        } else {
          const val = Math.round((r / totalRatio) * total);
          nextShares[m] = val;
          running += val;
        }
      });
      (nextShares as Record<string, any>)._splitMeta = { mode: 'ratio', ratios: editingExpense.ratios };
    } else if (editingExpense.type === 'exact') {
      const activeEntries = activeTrip.members
        .map((m) => ({ m, v: Math.max(0, Math.round(Number(editingExpense.exact[m] || '0') || 0)) }))
        .filter((x) => x.v > 0);
      const sumExact = activeEntries.reduce((s, x) => s + x.v, 0);
      if (sumExact !== Math.round(total)) {
        notify(`Total pembagian (${formatRp(sumExact)}) belum sama dengan Total (${formatRp(total)})`, true);
        return;
      }
      activeEntries.forEach(({ m, v }) => { nextShares[m] = v; });
      (nextShares as Record<string, any>)._splitMeta = { mode: 'exact', exact: editingExpense.exact };
    } else {
      let running = 0;
      const each = Math.round(total / parts.length);
      parts.forEach((m, idx) => {
        if (idx === parts.length - 1) {
          nextShares[m] = Math.max(0, Math.round(total - running));
        } else {
          nextShares[m] = each;
          running += each;
        }
      });
    }
    const nextParticipants =
      editingExpense.type === 'itemized'
        ? activeTrip.members
        : editingExpense.type === 'ratio' || editingExpense.type === 'exact'
        ? Object.keys(nextShares).filter((k) => k !== '_splitMeta')
        : parts;
    await supabase
      .from('expenses')
      .update({
        title: editingExpense.title.trim(),
        amount: Math.round(total),
        payer: editingExpense.payer,
        type: editingExpense.type,
        participants: nextParticipants,
        shares: nextShares,
      })
      .eq('id', editingExpense.id);
    setEditingExpense(null);
    await loadTripDetails(activeTrip.id);
    notify('Pesanan berhasil diperbarui!');
  };

  const handleGalleryUpload = async (files: FileList | null) => {
    if (!activeTrip || !files || files.length === 0) return;
    setUploadingPhoto(true);
    for (const file of Array.from(files)) {
      const url = await uploadToStorage(file);
      if (url) {
        await supabase.from('gallery').insert([
          {
            trip_id: activeTrip.id,
            title: file.name.replace(/\.[^/.]+$/, ''),
            tag: galleryTag,
            uploader: activeTrip.members[0] || 'Anggota',
            date_label: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
            image_url: url,
          },
        ]);
      }
    }
    setUploadingPhoto(false);
    await loadTripDetails(activeTrip.id);
    notify('Foto berhasil diunggah!');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center gap-2 text-base text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
        Memuat data TripBareng...
      </div>
    );
  }

  if (!activeTrip) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-4">
        <Palmtree className="w-12 h-12 text-emerald-600" />
        <h1 className="text-xl font-bold text-slate-900">Belum ada trip di database</h1>
        <p className="text-base text-slate-500 max-w-md">Jalankan script SQL seed atau buat trip pertamamu sekarang.</p>
        <button onClick={() => setShowNewTripModal(true)} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-base font-semibold">
          + Buat Trip Pertama
        </button>
      </div>
    );
  }

  const totalSpent = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const avgPerPerson = activeTrip.members.length > 0 ? totalSpent / activeTrip.members.length : 0;

  return (
    <div className="min-h-screen">
      {/* Toast */}
      {toast && (
        <div className={`fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-xl text-sm font-medium shadow-lg ${toast.error ? 'bg-rose-600 text-white' : 'bg-slate-900 text-white'}`}>
          {toast.msg}
        </div>
      )}

      {/* Lightbox */}
      {lightbox && (
        <div onClick={() => setLightbox(null)} className="fixed inset-0 z-50 bg-slate-900/80 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
              <span className="font-semibold text-base truncate">{lightbox.title}</span>
              <button onClick={() => setLightbox(null)} className="p-1 rounded-lg hover:bg-slate-100"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-4 flex justify-center bg-slate-50">
              <img src={lightbox.url} alt={lightbox.title} className="max-w-full max-h-[70vh] rounded-xl object-contain" />
            </div>
          </div>
        </div>
      )}

      {/* New Trip Modal */}
      {showNewTripModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form onSubmit={handleCreateTrip} className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Buat Trip Baru</h2>
              <button type="button" onClick={() => setShowNewTripModal(false)} className="p-1 text-slate-400"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3">
              <input value={newTripName} onChange={(e) => setNewTripName(e.target.value)} required placeholder="Nama Trip" className="w-full px-3 py-2 text-base rounded-lg border border-slate-200" />
              <div className="grid grid-cols-2 gap-3">
                <input type="date" value={newTripStart} onChange={(e) => setNewTripStart(e.target.value)} required className="w-full px-3 py-2 text-base rounded-lg border border-slate-200" />
                <input type="date" value={newTripEnd} onChange={(e) => setNewTripEnd(e.target.value)} required className="w-full px-3 py-2 text-base rounded-lg border border-slate-200" />
              </div>
              <input value={newTripMembers} onChange={(e) => setNewTripMembers(e.target.value)} required placeholder="Anggota (pisah koma)" className="w-full px-3 py-2 text-base rounded-lg border border-slate-200" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowNewTripModal(false)} className="px-3 py-2 text-sm text-slate-600">Batal</button>
              <button type="submit" className="px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 text-white">Buat Trip</button>
            </div>
          </form>
        </div>
      )}

      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="bg-slate-900 text-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
            {domainLock ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-emerald-400">TripBareng</span>
                <span className="text-slate-600">•</span>
                <span className="text-sm font-semibold text-white">{activeTrip.title}</span>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">Pilih Trip:</span>
                  <select
                    value={activeTrip.slug}
                    onChange={(e) => router.push(`/?trip=${e.target.value}`)}
                    className="bg-slate-800 text-white text-sm px-2.5 py-1.5 rounded-lg border border-slate-700"
                  >
                    {trips.map((t) => (
                      <option key={t.id} value={t.slug}>{t.title} ({formatTripDateRange(t.start_date, t.end_date)})</option>
                    ))}
                  </select>
                </div>
                <button onClick={() => setShowNewTripModal(true)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-sm font-medium">
                  <Plus className="w-3.5 h-3.5" /> Trip Baru
                </button>
              </>
            )}
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Palmtree className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl sm:text-xl font-bold text-slate-900">{activeTrip.title}</h1>
                  <button
                    onClick={() => {
                      setEditTitle(activeTrip.title);
                      setEditStart(activeTrip.start_date);
                      setEditEnd(activeTrip.end_date);
                      setEditingTrip(!editingTrip);
                    }}
                    className="p-1 text-slate-400 hover:text-emerald-600"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-sm text-slate-500">{formatTripDateRange(activeTrip.start_date, activeTrip.end_date)} • Tersinkronisasi Real-time</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-slate-100 text-slate-800 hover:bg-slate-200 transition"
              >
                <Download className="w-3.5 h-3.5" /> Export Excel
              </button>
              <button
                type="button"
                onClick={() => {
                  const url = domainLock ? window.location.origin : `${window.location.origin}/?trip=${activeTrip.slug}`;
                  navigator.clipboard?.writeText(url);
                  notify(`Link trip disalin: ${url}`);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition"
              >
                <Share2 className="w-3.5 h-3.5" /> Bagikan Link
              </button>
            </div>
          </div>

          {editingTrip && (
            <div className="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap items-center gap-2">
              <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="flex-1 min-w-[180px] px-3 py-1.5 text-base rounded-lg border border-slate-300" />
              <input type="date" value={editStart} onChange={(e) => setEditStart(e.target.value)} className="px-2.5 py-1.5 text-sm rounded-lg border border-slate-300" />
              <input type="date" value={editEnd} onChange={(e) => setEditEnd(e.target.value)} className="px-2.5 py-1.5 text-sm rounded-lg border border-slate-300" />
              <button onClick={handleSaveTripEdit} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-sm font-medium">Simpan</button>
            </div>
          )}

          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-slate-500">Anggota:</span>
            {activeTrip.members.map((m) => (
              <span key={m} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-sm font-medium">
                <button
                  type="button"
                  onClick={() => setAvatarPickerMember(m)}
                  className="inline-flex items-center gap-1 hover:opacity-80"
                  title="Pilih ikon lucu"
                >
                  <span>{memberAvatars[m] || '🙂'}</span>
                  <span>{m}</span>
                </button>
                {activeTrip.members.length > 2 && (
                  <button type="button" onClick={() => handleRemoveMember(m)} className="ml-0.5 text-emerald-600 hover:text-rose-600">&times;</button>
                )}
              </span>
            ))}
            <form onSubmit={handleAddMember} className="inline-flex items-center gap-1">
              <input value={newMember} onChange={(e) => setNewMember(e.target.value)} placeholder="+ Nama" className="w-24 px-2.5 py-1 text-sm rounded-full border border-slate-200" />
              <button type="submit" className="px-2.5 py-1 rounded-full bg-slate-800 text-white text-sm font-medium">Tambah</button>
            </form>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto border-t border-slate-100">
          {[
            { id: 'itinerary', label: 'Itinerary', icon: CalendarDays },
            { id: 'expenses', label: 'Pengeluaran & Hutang', icon: Wallet },
            { id: 'splitter', label: 'Split Struk Per Item', icon: Receipt },
            { id: 'gallery', label: 'Galeri & Struk', icon: Images },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`flex items-center gap-1.5 px-3.5 py-2.5 text-sm sm:text-base font-medium border-b-2 whitespace-nowrap ${
                  active ? 'border-emerald-600 text-emerald-700 font-semibold' : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* KPIs */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Total Pengeluaran', value: formatRp(totalSpent), sub: `${expenses.length} transaksi`, icon: Wallet, color: 'text-emerald-600 bg-emerald-50' },
            { label: 'Rata-rata / Anggota', value: formatRp(avgPerPerson), sub: `${activeTrip.members.length} anggota`, icon: Users, color: 'text-teal-600 bg-teal-50' },
            { label: 'Agenda Itinerary', value: `${itinerary.length} Aktivitas`, sub: `${tripDays.length} hari`, icon: MapPin, color: 'text-amber-600 bg-amber-50' },
            { label: 'Galeri & Struk', value: `${gallery.length} File`, sub: 'Tersimpan di cloud', icon: Images, color: 'text-indigo-600 bg-indigo-50' },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-4 shadow-sm flex items-start justify-between gap-1.5">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-slate-500">{k.label}</p>
                  <p className="text-[13px] sm:text-xl font-bold text-slate-900 mt-0.5 leading-tight tabular-nums whitespace-nowrap">{k.value}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{k.sub}</p>
                </div>
                <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl ${k.color} flex items-center justify-center shrink-0`}>
                  <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
              </div>
            );
          })}
        </section>

        {/* TAB 1: ITINERARY */}
        {activeTab === 'itinerary' && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                <button onClick={() => setDayFilter('all')} className={`px-3 py-1.5 rounded-full text-sm font-medium ${dayFilter === 'all' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>Semua Hari</button>
                {tripDays.map((d) => (
                  <button key={d.key} onClick={() => setDayFilter(d.key)} className={`px-3 py-1.5 rounded-full text-sm font-bold ${dayFilter === d.key ? 'bg-slate-900 text-white' : d.isToday ? 'bg-emerald-50 border border-emerald-400 text-emerald-800' : d.isPast ? 'bg-slate-100 border border-slate-200 text-slate-400' : 'bg-white border border-slate-200 text-slate-700'}`}>{d.label}{d.isToday ? ' • Hari Ini' : ''}</button>
                ))}
              </div>
              <button onClick={() => setShowItinForm(!showItinForm)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-sm sm:text-base font-medium shrink-0">
                <Plus className="w-4 h-4" /> Tambah Aktivitas
              </button>
            </div>

            {showItinForm && (
              <form onSubmit={handleAddItinerary} className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <select value={itinDay} onChange={(e) => setItinDay(e.target.value)} className="px-3 py-2 text-base rounded-lg border border-slate-200">
                    {tripDays.map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}
                  </select>
                  <input type="time" value={itinTime} onChange={(e) => setItinTime(e.target.value)} className="px-3 py-2 text-base rounded-lg border border-slate-200" />
                  <input value={itinTitle} onChange={(e) => setItinTitle(e.target.value)} required placeholder="Nama Aktivitas" className="sm:col-span-2 px-3 py-2 text-base rounded-lg border border-slate-200" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input value={itinLocation} onChange={(e) => setItinLocation(e.target.value)} placeholder="Lokasi" className="px-3 py-2 text-base rounded-lg border border-slate-200" />
                  <select value={itinCategory} onChange={(e) => setItinCategory(e.target.value)} className="px-3 py-2 text-base rounded-lg border border-slate-200">
                    <option value="Wisata">Wisata</option>
                    <option value="Kuliner">Kuliner</option>
                    <option value="Transport">Transport</option>
                    <option value="Akomodasi">Akomodasi</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => openKeypad('Estimasi Biaya (Rp)', itinEst, 'currency', setItinEst)}
                    className="px-3 py-2 text-base rounded-lg border border-slate-200 bg-white text-left flex items-center justify-between"
                  >
                    <span className={itinEst ? 'text-slate-900 font-medium' : 'text-slate-400'}>
                      {itinEst ? formatRp(Number(itinEst)) : 'Estimasi (Rp)'}
                    </span>
                  </button>
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setShowItinForm(false)} className="px-3 py-2 text-sm text-slate-600">Batal</button>
                  <button type="submit" className="px-4 py-2 rounded-lg text-sm font-medium bg-emerald-600 text-white">Simpan</button>
                </div>
              </form>
            )}

            {(() => {
              const filtered = itinerary.filter((i) => dayFilter === 'all' || String(i.day) === dayFilter);
              const renderCard = (item: ItineraryItem, muted = false) => {
                const dayMeta = tripDays.find((d) => d.key === String(item.day));
                return (
                  <div key={item.id} className={`bg-white rounded-2xl border p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${muted ? 'border-slate-200 opacity-70' : dayMeta?.isToday ? 'border-emerald-400 ring-1 ring-emerald-200' : 'border-slate-200'}`}>
                    <div className="flex items-start gap-3.5">
                      <div className={`px-2.5 py-1.5 rounded-xl text-center shrink-0 min-w-[74px] ${dayMeta?.isToday ? 'bg-emerald-50' : 'bg-slate-100'}`}>
                        <div className="text-xs font-semibold text-slate-500 uppercase">Hari {item.day}{dayMeta ? <> • <span className="font-bold text-slate-900">{dayMeta.shortDate}</span></> : null}</div>
                        <div className="text-base font-bold text-slate-900">{item.time}</div>
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">{item.category}</span>
                          {dayMeta?.isToday && <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-600 text-white">Hari Ini</span>}
                          {muted && <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-200 text-slate-600">Selesai</span>}
                        </div>
                        <p className="text-sm text-slate-500 mt-1 flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-slate-400" /> {item.location || '-'}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-3">
                      <div className="text-right">
                        <div className="text-xs text-slate-400">Estimasi</div>
                        <div className="text-sm font-semibold text-slate-700">{item.est > 0 ? formatRp(item.est) : 'Gratis / Opsional'}</div>
                      </div>
                      <button
                        onClick={async () => {
                          await supabase.from('itinerary').delete().eq('id', item.id);
                          await loadTripDetails(activeTrip.id);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              };

              if (dayFilter !== 'all') {
                return <div className="space-y-3">{filtered.map((item) => renderCard(item, !!tripDays.find((d) => d.key === String(item.day))?.isPast))}</div>;
              }

              const upcoming = filtered.filter((item) => !tripDays.find((d) => d.key === String(item.day))?.isPast);
              const past = filtered.filter((item) => !!tripDays.find((d) => d.key === String(item.day))?.isPast);
              return (
                <div className="space-y-3">
                  {upcoming.map((item) => renderCard(item, false))}
                  {past.length > 0 && (
                    <div className="pt-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-200 px-3 py-1 rounded-full">Sudah Lewat ({past.length})</span>
                      </div>
                      {past.map((item) => renderCard(item, true))}
                    </div>
                  )}
                </div>
              );
            })()}
          </section>
        )}

        {/* TAB 2: EXPENSES & DEPOSITS */}
        {activeTab === 'expenses' && (
          <section className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Ringkasan Saldo &amp; Pelunasan</h2>
                <p className="text-sm text-slate-500">Menggabungkan setoran deposit, pengeluaran umum, dan struk per item.</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {activeTrip.members.map((m) => {
                  const val = balances.net[m] || 0;
                  const cls = val > 100 ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : val < -100 ? 'text-rose-700 bg-rose-50 border-rose-200' : 'text-slate-600 bg-slate-50 border-slate-200';
                  return (
                    <div key={m} className={`p-3 rounded-xl border ${cls}`}>
                      <div className="text-sm font-bold">{m}</div>
                      <div className="text-sm font-semibold mt-0.5">
                        {val > 100 ? `Terima +${formatRp(val)}` : val < -100 ? `Bayar ${formatRp(Math.abs(val))}` : 'Lunas (Rp 0)'}
                      </div>
                      <div className="text-xs opacity-80 mt-1">Bayar: {formatRp(balances.paid[m])} • Porsi: {formatRp(balances.owed[m])}</div>
                      {balances.depHeld[m] > 0 && <div className="text-xs font-medium mt-0.5">Pegang Titipan: {formatRp(balances.depHeld[m])}</div>}
                      {balances.depSent[m] > 0 && <div className="text-xs font-medium mt-0.5">Deposit: {formatRp(balances.depSent[m])}</div>}
                    </div>
                  );
                })}
              </div>
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 space-y-1.5">
                <h3 className="text-sm font-semibold text-emerald-900 uppercase flex items-center gap-1.5"><ArrowLeftRight className="w-3.5 h-3.5" /> Rekomendasi Transfer Pelunasan</h3>
                {balances.settlements.length === 0 ? (
                  <p className="text-sm text-emerald-800">Semua sudah seimbang!</p>
                ) : (
                  balances.settlements.map((s, idx) => (
                    <div key={idx} className="flex justify-between bg-white/80 px-3 py-2 rounded-lg border border-emerald-100 text-sm sm:text-base">
                      <span><strong>{s.from}</strong> transfer ke <strong>{s.to}</strong></span>
                      <span className="font-bold text-emerald-700">{formatRp(s.amount)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Deposits */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Setoran Deposit / Titipan Uang Awal</h2>
                  <p className="text-sm text-slate-500">Catat penyetor dan siapa yang dititipi uang kas.</p>
                </div>
                <button onClick={() => setShowDepForm(!showDepForm)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 text-white text-sm font-medium">
                  <PiggyBank className="w-4 h-4" /> Catat Deposit
                </button>
              </div>
              {showDepForm && (
                <form onSubmit={handleAddDeposit} className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <select value={depFrom} onChange={(e) => setDepFrom(e.target.value)} className="px-3 py-2 text-base rounded-lg border border-slate-200 bg-white">
                    {activeTrip.members.map((m) => <option key={m} value={m}>Dari: {m}</option>)}
                  </select>
                  <select value={depTo} onChange={(e) => setDepTo(e.target.value)} className="px-3 py-2 text-base rounded-lg border border-slate-200 bg-white">
                    {activeTrip.members.map((m) => <option key={m} value={m}>Titip ke: {m}</option>)}
                  </select>
                  <button
                    type="button"
                    onClick={() => openKeypad('Nominal Setoran (Rp)', depAmount, 'currency', setDepAmount)}
                    className="px-3 py-2 text-base rounded-lg border border-slate-200 bg-white text-left"
                  >
                    <span className={depAmount ? 'text-slate-900 font-medium' : 'text-slate-400'}>
                      {depAmount ? formatRp(Number(depAmount)) : 'Nominal (Rp)'}
                    </span>
                  </button>
                  <div className="flex gap-2">
                    <input value={depNote} onChange={(e) => setDepNote(e.target.value)} placeholder="Catatan" className="flex-1 px-3 py-2 text-base rounded-lg border border-slate-200 bg-white" />
                    <button type="submit" className="px-3 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium">Simpan</button>
                  </div>
                </form>
              )}
              <div className="space-y-2">
                {deposits.map((dp) => (
                  <div key={dp.id} className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-teal-50/50 border border-teal-100">
                    <div>
                      <div className="text-sm sm:text-base font-medium"><strong>{dp.sender}</strong> titip ke <strong>{dp.recipient}</strong></div>
                      <div className="text-xs text-slate-500">{dp.note} • {dp.date_label}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm sm:text-base font-bold text-teal-700">{formatRp(dp.amount)}</span>
                      <button onClick={async () => { await supabase.from('deposits').delete().eq('id', dp.id); await loadTripDetails(activeTrip.id); }} className="p-1 text-slate-400 hover:text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Expenses */}
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Daftar Pengeluaran Trip</h2>
              <button onClick={() => setShowExpForm(!showExpForm)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium">
                <Plus className="w-4 h-4" /> Catat Pengeluaran
              </button>
            </div>
            {showExpForm && (
              <form onSubmit={handleAddExpense} className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input value={expTitle} onChange={(e) => setExpTitle(e.target.value)} required placeholder="Keperluan" className="px-3 py-2 text-base rounded-lg border border-slate-200" />
                  <button
                    type="button"
                    onClick={() => openKeypad('Total Pengeluaran (Rp)', expAmount, 'currency', setExpAmount)}
                    className="px-3 py-2 text-base rounded-lg border border-slate-200 bg-white text-left"
                  >
                    <span className={expAmount ? 'text-slate-900 font-medium' : 'text-slate-400'}>
                      {expAmount ? formatRp(Number(expAmount)) : 'Total (Rp)'}
                    </span>
                  </button>
                  <select value={expPayer} onChange={(e) => setExpPayer(e.target.value)} className="px-3 py-2 text-base rounded-lg border border-slate-200 bg-white">
                    {activeTrip.members.map((m) => <option key={m} value={m}>Dibayar: {m}</option>)}
                  </select>
                </div>
                <div className="space-y-2.5 pt-1">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide">Cara Pembagian</label>
                  <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
                    {[
                      { id: 'equal', label: 'Bagi Rata' },
                      { id: 'ratio', label: 'Porsi / Tiket' },
                      { id: 'exact', label: 'Nominal Manual' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setExpSplitMode(opt.id as 'equal' | 'ratio' | 'exact')}
                        className={`py-2 px-1.5 rounded-lg text-xs font-bold transition ${expSplitMode === opt.id ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {expSplitMode === 'equal' && (
                    <div className="flex flex-wrap gap-2">
                      {activeTrip.members.map((m) => (
                        <label key={m} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm font-medium cursor-pointer ${expParticipants.includes(m) ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={expParticipants.includes(m)}
                            onChange={(e) => setExpParticipants(e.target.checked ? [...expParticipants, m] : expParticipants.filter((x) => x !== m))}
                          />
                          {expParticipants.includes(m) ? '✓ ' : ''}{m}
                        </label>
                      ))}
                    </div>
                  )}

                  {expSplitMode === 'ratio' && (() => {
                    const totalRatio = activeTrip.members.reduce((s, m) => s + (Math.max(0, parseFloat(expRatios[m] || '0') || 0)), 0);
                    const totalAmt = Number(expAmount) || 0;
                    return (
                      <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                        <p className="text-xs text-slate-600">Contoh: <strong>Kenny 2 tiket, Harry 3 tiket</strong> atau hotel <strong>1, 1, 0.5, 0.5</strong> kamar. Sistem membagi otomatis sesuai porsi.</p>
                        <div className="grid grid-cols-2 gap-2">
                          {activeTrip.members.map((m) => {
                            const r = Math.max(0, parseFloat(expRatios[m] || '0') || 0);
                            const share = totalRatio > 0 && totalAmt > 0 ? Math.round((r / totalRatio) * totalAmt) : 0;
                            return (
                              <div
                                key={m}
                                className={`rounded-xl border transition flex items-stretch overflow-hidden ${r > 0 ? 'bg-white border-emerald-400' : 'bg-white border-slate-200'}`}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = Number((r + 1).toFixed(2));
                                    setExpRatios((prev) => ({ ...prev, [m]: String(next) }));
                                  }}
                                  className="flex-1 p-2.5 text-left active:bg-emerald-50 transition min-w-0"
                                  title="Ketuk untuk +1 porsi"
                                >
                                  <div className="text-sm font-bold text-slate-800 truncate">{renderMemberLabel(m)}</div>
                                  <div className="text-xs text-slate-500 mt-0.5 tabular-nums truncate">{share > 0 ? formatRp(share) : 'Ketuk +1'}</div>
                                </button>
                                <div className="flex flex-col border-l border-slate-100 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => openKeypad(`Porsi / Tiket / Kamar — ${m}`, expRatios[m] || '', 'ratio', (v) => setExpRatios((prev) => ({ ...prev, [m]: v })))}
                                    className="flex-1 px-2.5 text-sm font-bold text-emerald-700 bg-emerald-50/60 hover:bg-emerald-100 tabular-nums"
                                    title="Edit manual / desimal"
                                  >
                                    {r || 0}
                                  </button>
                                  {r > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = Math.max(0, Number((r - 1).toFixed(2)));
                                        setExpRatios((prev) => ({ ...prev, [m]: next === 0 ? '' : String(next) }));
                                      }}
                                      className="px-2.5 py-0.5 text-xs font-bold text-rose-600 bg-rose-50/70 hover:bg-rose-100 border-t border-slate-100"
                                      title="Kurangi 1"
                                    >
                                      −
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  {expSplitMode === 'exact' && (() => {
                    const totalAmt = Math.round(Number(expAmount) || 0);
                    const sumExact = activeTrip.members.reduce((s, m) => s + Math.max(0, Math.round(Number(expExact[m] || '0') || 0)), 0);
                    const diff = totalAmt - sumExact;
                    return (
                      <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-600">Isi nominal per orang (mis. kamar):</span>
                          <span className={`font-bold ${totalAmt > 0 && diff === 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
                            {totalAmt > 0 && diff === 0 ? 'Pas!' : diff > 0 ? `Sisa ${formatRp(diff)}` : `Lebih ${formatRp(Math.abs(diff))}`}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {activeTrip.members.map((m) => {
                            const val = Math.max(0, Math.round(Number(expExact[m] || '0') || 0));
                            return (
                              <button
                                key={m}
                                type="button"
                                onClick={() => openKeypad(`Nominal — ${m}`, expExact[m] || '', 'currency', (v) => setExpExact((prev) => ({ ...prev, [m]: v })))}
                                className="p-2.5 rounded-xl bg-white border border-slate-200 text-left hover:border-emerald-300 transition"
                              >
                                <span className="block text-sm font-bold text-slate-800">{renderMemberLabel(m)}</span>
                                <span className="block text-xs font-semibold text-emerald-700 mt-0.5 tabular-nums">{formatRp(val)}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  <div className="pt-1">
                    <input type="file" accept="image/*" onChange={(e) => setExpReceiptFile(e.target.files?.[0] || null)} className="text-sm" />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setShowExpForm(false)} className="px-3 py-2 text-sm text-slate-600">Batal</button>
                  <button type="submit" className="px-4 py-2 rounded-lg text-sm font-medium bg-emerald-600 text-white">Simpan</button>
                </div>
              </form>
            )}
            <div className="space-y-2.5">
              {expenses.map((ex) => (
                <div key={ex.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">{ex.title}</h3>
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                        {ex.type === 'itemized'
                          ? 'Split Per Item'
                          : ex.type === 'ratio'
                          ? `Porsi / Tiket (${ex.participants.length})`
                          : ex.type === 'exact'
                          ? `Nominal Manual (${ex.participants.length})`
                          : `Bagi Rata (${ex.participants.length})`}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 mt-1">Dibayar oleh <strong>{ex.payer}</strong> • {ex.date_label}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => setViewingExpense(ex)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-sm font-semibold transition"
                    >
                      Rincian
                    </button>
                    {ex.receipt_url && (
                      <button onClick={() => setLightbox({ title: ex.title, url: ex.receipt_url! })} className="px-2.5 py-1 rounded-lg bg-slate-100 text-sm font-medium">Struk</button>
                    )}
                    <span className="text-base font-bold text-slate-900">{formatRp(ex.amount)}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const rawShares = ex.shares || {};
                        const meta = rawShares._splitMeta || {};
                        const restoredRatios: Record<string, string> = meta.ratios ? { ...meta.ratios } : {};
                        const restoredExact: Record<string, string> = meta.exact ? { ...meta.exact } : {};
                        if (Object.keys(restoredExact).length === 0) {
                          activeTrip.members.forEach((m) => {
                            if (rawShares[m] && Number(rawShares[m]) > 0) {
                              restoredExact[m] = String(Math.round(Number(rawShares[m])));
                            }
                          });
                        }
                        setEditingExpense({
                          id: ex.id,
                          title: ex.title,
                          amount: String(ex.amount || 0),
                          payer: ex.payer,
                          type: ex.type || 'equal',
                          participants: Array.isArray(ex.participants) && ex.participants.length ? [...ex.participants] : [...activeTrip.members],
                          shares: rawShares,
                          ratios: restoredRatios,
                          exact: restoredExact,
                        });
                      }}
                      className="p-2 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition"
                      aria-label="Edit pesanan"
                      title="Edit pesanan"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => { await supabase.from('expenses').delete().eq('id', ex.id); await loadTripDetails(activeTrip.id); }}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                      aria-label="Hapus pesanan"
                      title="Hapus pesanan"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 3: ITEMIZED SPLITTER (GEMINI AI) */}
        {activeTab === 'splitter' && (
          <section className="space-y-5">
            <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-xs font-medium mb-1">
                  <Sparkles className="w-3.5 h-3.5" /> Gemini AI Scan Struk Otomatis
                </div>
                <h2 className="text-xl font-bold">Split Struk Makan Per Item</h2>
                <p className="text-sm text-emerald-50">Upload foto struk, biar AI yang mengekstrak daftar menu dan harganya otomatis.</p>
              </div>
              <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-emerald-700 text-sm font-semibold shadow-sm shrink-0">
                {scanningReceipt ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                {scanningReceipt ? 'Membaca Struk...' : 'Upload & Scan Struk'}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleReceiptScan(e.target.files[0])} />
              </label>
            </div>

            {editingSplitId && (
              <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-base font-bold text-amber-900">Sedang Mengedit Split Bill: {splitMerchant}</p>
                  <p className="text-sm text-amber-800">Ubah menu, pajak, atau pembagian orang di bawah. Saat disimpan, pesanan lama akan diperbarui (tidak dobel).</p>
                </div>
                <button
                  type="button"
                  onClick={() => { setEditingSplitId(null); setSplitItems([]); }}
                  className="px-3 py-2 rounded-xl bg-white border border-amber-300 text-sm font-semibold text-amber-900 shrink-0"
                >
                  Batal Edit
                </button>
              </div>
            )}

            {splitReceiptPreview && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img src={splitReceiptPreview} alt="Struk" className="w-14 h-14 object-cover rounded-xl" />
                  <span className="text-sm text-emerald-700 font-medium">Foto struk siap dilampirkan</span>
                </div>
                <button onClick={() => { setSplitReceiptFile(null); setSplitReceiptPreview(null); }} className="text-sm text-rose-600">Hapus</button>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="col-span-2 sm:col-span-2 space-y-1">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide">Nama Resto / Toko</label>
                  <input value={splitMerchant} onChange={(e) => setSplitMerchant(e.target.value)} placeholder="Contoh: Warung Jogja" className="w-full px-3 py-2 text-lg sm:text-base rounded-lg border border-slate-200" />
                </div>
                <div className="col-span-2 sm:col-span-1 space-y-1">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide">Ditalangi Oleh</label>
                  <select value={splitPayer} onChange={(e) => setSplitPayer(e.target.value)} className="w-full px-3 py-2 text-lg sm:text-base rounded-lg border border-slate-200 bg-white">
                    {activeTrip.members.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide">Pajak (%)</label>
                  <button
                    type="button"
                    onClick={() => openKeypad('Pajak (%)', splitTax, 'percent', (v) => setSplitTax(Number(v) || 0))}
                    className="w-full px-3 py-2 text-base rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 flex items-center justify-between transition"
                  >
                    <span className="font-semibold text-slate-900">{splitTax}</span>
                    <span className="text-slate-400 text-sm font-medium">%</span>
                  </button>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide">Service (%)</label>
                  <button
                    type="button"
                    onClick={() => openKeypad('Service (%)', splitService, 'percent', (v) => setSplitService(Number(v) || 0))}
                    className="w-full px-3 py-2 text-base rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 flex items-center justify-between transition"
                  >
                    <span className="font-semibold text-slate-900">{splitService}</span>
                    <span className="text-slate-400 text-sm font-medium">%</span>
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center">
                <h3 className="text-base font-semibold">Daftar Menu</h3>
                <span className="text-sm text-slate-500">{splitItems.length} item</span>
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {splitItems.length === 0 ? (
                  <div className="p-6 text-center text-sm text-slate-500">Upload struk di atas atau klik + Tambah Item.</div>
                ) : (
                  splitItems.map((item) => (
                    <div key={item.id} className="p-3 space-y-2">
                      <div className="grid grid-cols-12 gap-2 items-end">
                        <div className="col-span-12 sm:col-span-5 space-y-0.5">
                          <label className="block text-xs font-semibold text-slate-500 uppercase">Nama Menu</label>
                          <input
                            id={`split-name-${item.id}`}
                            value={item.name}
                            placeholder="Contoh: Nasi Goreng"
                            onChange={(e) => setSplitItems(splitItems.map((x) => x.id === item.id ? { ...x, name: e.target.value } : x))}
                            className="w-full px-3 py-2 text-lg rounded-lg border border-slate-200"
                          />
                        </div>
                        <div className="col-span-3 sm:col-span-2 space-y-0.5">
                          <label className="block text-xs font-semibold text-slate-500 uppercase text-center">Qty</label>
                          <button
                            type="button"
                            onClick={() => openKeypad(`Qty — ${item.name || 'Menu'}`, item.qty, 'qty', (v) => setSplitItems(splitItems.map((x) => x.id === item.id ? { ...x, qty: Number(v) || 1 } : x)))}
                            className="w-full px-2 py-1.5 text-base font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-center transition"
                          >
                            {item.qty}
                          </button>
                        </div>
                        <div className="col-span-5 sm:col-span-3 space-y-0.5">
                          <label className="block text-xs font-semibold text-slate-500 uppercase">Harga Satuan</label>
                          <button
                            type="button"
                            onClick={() => openKeypad(`Harga Satuan — ${item.name || 'Menu'}`, item.price, 'currency', (v) => setSplitItems(splitItems.map((x) => x.id === item.id ? { ...x, price: Number(v) || 0 } : x)))}
                            className="w-full px-2.5 py-1.5 text-base font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-left transition"
                          >
                            {formatRp(item.price)}
                          </button>
                        </div>
                        <div className="col-span-4 sm:col-span-2 flex justify-end items-center gap-1 pb-1">
                          <span className="text-sm font-bold text-slate-800">{formatRp(item.price * item.qty)}</span>
                          <button onClick={() => setSplitItems(splitItems.filter((x) => x.id !== item.id))} className="p-1 text-slate-400 hover:text-rose-600"><X className="w-4 h-4" /></button>
                        </div>
                      </div>
                      <div className="space-y-2 pt-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-500">Pembagian item ini:</span>
                          <div className="inline-flex bg-slate-100 p-0.5 rounded-lg">
                            <button
                              type="button"
                              onClick={() => setSplitItems(splitItems.map((x) => {
                                if (x.id !== item.id) return x;
                                const initW: Record<string, number> = { ...(x.weights || {}) };
                                if (Object.keys(initW).length === 0) {
                                  activeTrip.members.forEach((m) => {
                                    initW[m] = 0;
                                  });
                                }
                                return { ...x, mode: 'ratio', weights: initW };
                              }))}
                              className={`px-2.5 py-1 rounded-md text-xs font-bold transition ${item.mode === 'ratio' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'}`}
                            >
                              Atur Porsi
                            </button>
                            <button
                              type="button"
                              onClick={() => setSplitItems(splitItems.map((x) => x.id === item.id ? { ...x, mode: 'equal' } : x))}
                              className={`px-2.5 py-1 rounded-md text-xs font-bold transition ${(item.mode || 'equal') === 'equal' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'}`}
                            >
                              Bagi Rata
                            </button>
                          </div>
                        </div>

                        {(item.mode || 'equal') === 'equal' ? (
                          <div className="flex flex-wrap gap-1.5">
                            {activeTrip.members.map((m) => {
                              const on = item.assignees.includes(m);
                              return (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => setSplitItems(splitItems.map((x) => x.id === item.id ? { ...x, assignees: on ? x.assignees.filter((a) => a !== m) : [...x.assignees, m] } : x))}
                                  className={`px-2.5 py-1 rounded-full text-sm font-medium border ${on ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-600 border-slate-200'}`}
                                >
                                  {on ? '✓ ' : ''}{m}
                                </button>
                              );
                            })}
                          </div>
                        ) : (() => {
                          const wMap = item.weights || {};
                          const totalW = activeTrip.members.reduce((s, m) => s + (Math.max(0, Number(wMap[m]) || 0)), 0);
                          const lineTotal = (Number(item.price) || 0) * (Number(item.qty) || 1);
                          return (
                            <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-2">
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-slate-500">Ketuk nama <strong>+1</strong>, angka utk desimal</span>
                                <span className={`font-bold ${Math.abs(totalW - item.qty) < 0.001 ? 'text-emerald-700' : 'text-amber-700'}`}>
                                  {Number(totalW.toFixed(2))} / {item.qty}
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-1.5">
                                {activeTrip.members.map((m) => {
                                  const w = Math.max(0, Number(wMap[m]) || 0);
                                  const share = totalW > 0 ? Math.round((w / totalW) * lineTotal) : 0;
                                  return (
                                    <div
                                      key={m}
                                      className={`rounded-lg border transition flex items-stretch overflow-hidden ${w > 0 ? 'bg-white border-emerald-400' : 'bg-white/80 border-slate-200'}`}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => setSplitItems((prev) => prev.map((x) => {
                                          if (x.id !== item.id) return x;
                                          const curW = Math.max(0, Number(x.weights?.[m]) || 0);
                                          const nextW = { ...(x.weights || {}), [m]: Number((curW + 1).toFixed(2)) };
                                          return { ...x, mode: 'ratio', weights: nextW };
                                        }))}
                                        className="flex-1 p-2 text-left active:bg-emerald-50 transition min-w-0"
                                        title="Ketuk untuk +1 porsi"
                                      >
                                        <div className="text-sm font-bold text-slate-800 truncate">{renderMemberLabel(m)}</div>
                                        <div className="text-xs text-slate-500 tabular-nums truncate">{share > 0 ? formatRp(share) : 'Ketuk +1'}</div>
                                      </button>
                                      <div className="flex flex-col border-l border-slate-100 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => openKeypad(
                                            `Porsi ${item.name || 'Menu'} — ${m}`,
                                            w === 0 ? '' : String(w),
                                            'ratio',
                                            (v) => setSplitItems((prev) => prev.map((x) => {
                                              if (x.id !== item.id) return x;
                                              const nextW = { ...(x.weights || {}), [m]: parseFloat(v) || 0 };
                                              return { ...x, mode: 'ratio', weights: nextW };
                                            }))
                                          )}
                                          className="flex-1 px-2.5 text-sm font-bold text-emerald-700 bg-emerald-50/60 hover:bg-emerald-100 tabular-nums"
                                          title="Edit manual / desimal"
                                        >
                                          {w}
                                        </button>
                                        {w > 0 && (
                                          <button
                                            type="button"
                                            onClick={() => setSplitItems((prev) => prev.map((x) => {
                                              if (x.id !== item.id) return x;
                                              const curW = Math.max(0, Number(x.weights?.[m]) || 0);
                                              const nextW = { ...(x.weights || {}), [m]: Math.max(0, Number((curW - 1).toFixed(2))) };
                                              return { ...x, mode: 'ratio', weights: nextW };
                                            }))}
                                            className="px-2.5 py-0.5 text-xs font-bold text-rose-600 bg-rose-50/70 hover:bg-rose-100 border-t border-slate-100"
                                            title="Kurangi 1"
                                          >
                                            −
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <button
                type="button"
                onClick={addSplitMenuItem}
                className="w-full py-3 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/70 hover:bg-emerald-100/70 text-emerald-800 font-semibold text-base flex items-center justify-center gap-2 transition"
              >
                <Plus className="w-5 h-5" /> Tambah Menu Baru
              </button>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-1.5 text-base">
                  <div className="flex justify-between"><span>Subtotal</span><span>{formatRp(splitTotals.subtotal)}</span></div>
                  <div className="flex justify-between"><span>Pajak ({splitTax}%)</span><span>{formatRp(splitTotals.taxAmount)}</span></div>
                  <div className="flex justify-between"><span>Service ({splitService}%)</span><span>{formatRp(splitTotals.serviceAmount)}</span></div>
                  <div className="flex justify-between font-bold text-lg pt-2 border-t border-slate-200">
                    <span>Grand Total</span>
                    <span className="text-emerald-700">{formatRp(splitTotals.grandTotal)}</span>
                  </div>
                </div>
                <div className="lg:col-span-2 border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeTrip.members.map((m) => (
                      <div key={m} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-center">
                        <span className="text-sm font-bold">{m}</span>
                        <span className="text-base font-bold text-emerald-700">{formatRp(splitTotals.personFinal[m]?.total || 0)}</span>
                      </div>
                    ))}
                  </div>
                  <button onClick={handleSaveSplitExpense} className="self-end inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold">
                    <CheckCircle2 className="w-4 h-4" /> {editingSplitId ? 'Simpan Perubahan Split Bill' : 'Simpan Struk ke Pengeluaran'}
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* TAB 4: GALLERY */}
        {activeTab === 'gallery' && (
          <section className="space-y-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">Galeri Foto &amp; Arsip Struk</h2>
                <p className="text-sm text-slate-500">Semua foto tersimpan di Supabase Storage dan bisa dilihat semua anggota.</p>
              </div>
              <div className="flex items-center gap-2">
                <select value={galleryTag} onChange={(e) => setGalleryTag(e.target.value)} className="px-3 py-2 text-sm rounded-xl border border-slate-200">
                  <option value="Foto Liburan">Foto Liburan</option>
                  <option value="Struk Belanja">Struk Belanja</option>
                </select>
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold">
                  {uploadingPhoto ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  Upload Foto
                  <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleGalleryUpload(e.target.files)} />
                </label>
              </div>
            </div>

            <div className="flex gap-1.5">
              {['all', 'Foto Liburan', 'Struk Belanja'].map((f) => (
                <button key={f} onClick={() => setGalleryFilter(f)} className={`px-3 py-1.5 rounded-full text-sm font-medium ${galleryFilter === f ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
                  {f === 'all' ? 'Semua' : f}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {gallery.filter((g) => galleryFilter === 'all' || g.tag === galleryFilter).map((g) => (
                <div key={g.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                  <button onClick={() => setLightbox({ title: g.title, url: g.image_url })} className="block w-full h-44 bg-slate-100 overflow-hidden">
                    <img src={g.image_url} alt={g.title} className="w-full h-full object-cover" />
                  </button>
                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-700">{g.tag}</span>
                      <h3 className="text-base font-semibold truncate mt-1">{g.title}</h3>
                      <p className="text-xs text-slate-400">Oleh {g.uploader} • {g.date_label}</p>
                    </div>
                    <button onClick={async () => { await supabase.from('gallery').delete().eq('id', g.id); await loadTripDetails(activeTrip.id); }} className="p-1.5 text-slate-400 hover:text-rose-600"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Read-only Split Bill / Expense Detail Modal */}
      {viewingExpense && (() => {
        const rawShares = viewingExpense.shares || {};
        const meta = rawShares._splitMeta || null;
        const items: SplitLineItem[] = Array.isArray(meta?.items) ? meta.items : [];
        const taxPct = typeof meta?.taxPct === 'number' ? meta.taxPct : 0;
        const servicePct = typeof meta?.servicePct === 'number' ? meta.servicePct : 0;
        const subtotal = items.reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.qty) || 1), 0);
        const taxAmt = subtotal * (taxPct / 100);
        const serviceAmt = subtotal * (servicePct / 100);
        const typeLabel =
          viewingExpense.type === 'itemized'
            ? 'Split Per Item'
            : viewingExpense.type === 'ratio'
            ? 'Porsi / Tiket'
            : viewingExpense.type === 'exact'
            ? 'Nominal Manual'
            : 'Bagi Rata';
        const ratios: Record<string, string> = meta?.ratios || {};

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
            onClick={() => setViewingExpense(null)}
          >
            <div
              className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 p-5 space-y-4 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 mb-1">
                    {typeLabel}
                  </span>
                  <h3 className="text-xl font-bold text-slate-900 break-words">{viewingExpense.title}</h3>
                  <p className="text-sm text-slate-500 mt-0.5">
                    Dibayar oleh <strong>{renderMemberLabel(viewingExpense.payer)}</strong> • {viewingExpense.date_label}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingExpense(null)}
                  className="p-2 rounded-full text-slate-400 hover:bg-slate-100 shrink-0"
                  aria-label="Tutup"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between border-b border-emerald-200/80 pb-2">
                  <span className="text-sm font-semibold text-emerald-900">Total Tagihan</span>
                  <span className="text-lg font-bold text-emerald-800 tabular-nums">{formatRp(viewingExpense.amount)}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                  {activeTrip.members.map((m) => {
                    const share = Math.round(Number(rawShares[m]) || 0);
                    const ratioVal = ratios[m] && Number(ratios[m]) > 0 ? ` (${ratios[m]} porsi)` : '';
                    return (
                      <div key={m} className="bg-white rounded-xl border border-emerald-100 px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-slate-800 break-words">{renderMemberLabel(m)}{ratioVal}</span>
                        <span className={`text-sm font-bold tabular-nums whitespace-nowrap shrink-0 ${share > 0 ? 'text-slate-900' : 'text-slate-400'}`}>
                          {formatRp(share)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {viewingExpense.type === 'itemized' && (
                <div className="space-y-2.5">
                  <h4 className="text-sm font-bold text-slate-800">Daftar Menu ({items.length} item)</h4>
                  {items.length > 0 ? (
                    <>
                      <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                        {items.map((it) => {
                          const qty = Number(it.qty) || 1;
                          const price = Number(it.price) || 0;
                          const lineTotal = qty * price;
                          let splitDesc = '';
                          if (it.mode === 'ratio' && it.weights) {
                            const parts = activeTrip.members
                              .filter((m) => (Number(it.weights?.[m]) || 0) > 0)
                              .map((m) => `${renderMemberLabel(m)}: ${it.weights?.[m]}`);
                            splitDesc = parts.length > 0 ? parts.join(' • ') : 'Belum dipilih';
                          } else {
                            const parts = (it.assignees || []).filter((a) => activeTrip.members.includes(a));
                            splitDesc = parts.length > 0 ? `Bagi rata: ${parts.map((p) => renderMemberLabel(p)).join(', ')}` : 'Belum dipilih';
                          }
                          return (
                            <div key={it.id} className="p-3 bg-white flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-900">{it.name || 'Menu'}</p>
                                <p className="text-xs text-slate-500 tabular-nums mt-0.5">{qty} × {formatRp(price)}</p>
                                <p className="text-xs text-emerald-700 mt-1">{splitDesc}</p>
                              </div>
                              <span className="text-sm font-bold text-slate-900 tabular-nums shrink-0">{formatRp(lineTotal)}</span>
                            </div>
                          );
                        })}
                      </div>
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1 text-sm">
                        <div className="flex justify-between text-slate-600">
                          <span>Subtotal</span>
                          <span className="tabular-nums">{formatRp(subtotal)}</span>
                        </div>
                        {taxPct > 0 && (
                          <div className="flex justify-between text-slate-600">
                            <span>Pajak ({taxPct}%)</span>
                            <span className="tabular-nums">{formatRp(taxAmt)}</span>
                          </div>
                        )}
                        {servicePct > 0 && (
                          <div className="flex justify-between text-slate-600">
                            <span>Service ({servicePct}%)</span>
                            <span className="tabular-nums">{formatRp(serviceAmt)}</span>
                          </div>
                        )}
                        <div className="flex justify-between font-bold text-slate-900 pt-1.5 border-t border-slate-200">
                          <span>Grand Total</span>
                          <span className="tabular-nums text-emerald-700">{formatRp(viewingExpense.amount)}</span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-3">
                      Pesanan ini disimpan sebelum fitur penyimpanan rincian aktif. Klik <strong>Edit Split Bill</strong> di bawah untuk mengisi ulang daftar menunya.
                    </p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                {viewingExpense.receipt_url && (
                  <button
                    type="button"
                    onClick={() => {
                      const url = viewingExpense.receipt_url!;
                      const title = viewingExpense.title;
                      setViewingExpense(null);
                      setLightbox({ title, url });
                    }}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Lihat Foto Struk
                  </button>
                )}
                {viewingExpense.type === 'itemized' && (
                  <button
                    type="button"
                    onClick={() => {
                      const exp = viewingExpense;
                      setViewingExpense(null);
                      openSplitForReedit(exp);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-sm font-bold hover:bg-emerald-100"
                  >
                    Edit Split Bill
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setViewingExpense(null)}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-bold"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Cute Member Icon Picker Modal */}
      {avatarPickerMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          onClick={() => setAvatarPickerMember(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-200 p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Pilih Ikon Lucu</h3>
                <p className="text-xs text-slate-500">Untuk anggota: <strong>{avatarPickerMember}</strong></p>
              </div>
              <button
                type="button"
                onClick={() => setAvatarPickerMember(null)}
                className="p-2 rounded-full text-slate-400 hover:bg-slate-100"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-6 gap-2">
              {CUTE_ICONS.map((icon) => {
                const selected = memberAvatars[avatarPickerMember] === icon;
                return (
                  <button
                    key={icon}
                    type="button"
                    onClick={() => setMemberAvatar(avatarPickerMember, icon)}
                    className={`h-12 rounded-2xl text-2xl flex items-center justify-center border transition active:scale-95 ${
                      selected
                        ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-200'
                        : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {icon}
                  </button>
                );
              })}
            </div>
            <div className="flex justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setMemberAvatar(avatarPickerMember, '')}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
              >
                Hapus Ikon
              </button>
              <button
                type="button"
                onClick={() => setAvatarPickerMember(null)}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Saved Expense Modal */}
      {editingExpense && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4" onClick={() => setEditingExpense(null)}>
          <form
            onSubmit={handleUpdateExpense}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 p-5 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-900">Edit Pesanan</h3>
              <button
                type="button"
                onClick={() => setEditingExpense(null)}
                className="p-2 rounded-full text-slate-400 hover:bg-slate-100"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-semibold text-slate-600">Nama Pesanan / Pengeluaran</label>
              <input
                value={editingExpense.title}
                onChange={(e) => setEditingExpense({ ...editingExpense, title: e.target.value })}
                className="w-full px-3 py-2.5 text-base rounded-xl border border-slate-200"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-semibold text-slate-600">Total Nominal (Rp)</label>
              <button
                type="button"
                onClick={() =>
                  openKeypad(
                    `Edit Total — ${editingExpense.title || 'Pesanan'}`,
                    editingExpense.amount,
                    'currency',
                    (v) => setEditingExpense((prev) => (prev ? { ...prev, amount: v || '0' } : null))
                  )
                }
                className="w-full px-3 py-2.5 text-lg font-bold rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-left text-slate-900 transition"
              >
                {formatRp(Number(editingExpense.amount) || 0)}
              </button>
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-semibold text-slate-600">Dibayar Oleh</label>
              <select
                value={editingExpense.payer}
                onChange={(e) => setEditingExpense({ ...editingExpense, payer: e.target.value })}
                className="w-full px-3 py-2.5 text-base rounded-xl border border-slate-200 bg-white"
              >
                {activeTrip.members.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            {editingExpense.type !== 'itemized' ? (
              <div className="space-y-2.5">
                <label className="block text-sm font-semibold text-slate-600">Cara Pembagian</label>
                <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
                  {[
                    { id: 'equal', label: 'Bagi Rata' },
                    { id: 'ratio', label: 'Porsi / Tiket' },
                    { id: 'exact', label: 'Nominal Manual' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setEditingExpense({ ...editingExpense, type: opt.id })}
                      className={`py-2 px-1 rounded-lg text-xs font-bold transition ${editingExpense.type === opt.id ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {editingExpense.type === 'equal' && (
                  <div className="flex flex-wrap gap-2">
                    {activeTrip.members.map((m) => {
                      const checked = editingExpense.participants.includes(m);
                      return (
                        <label
                          key={m}
                          className={`inline-flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium border cursor-pointer ${checked ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-700 border-slate-200'}`}
                        >
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={checked}
                            onChange={(e) =>
                              setEditingExpense({
                                ...editingExpense,
                                participants: e.target.checked
                                  ? [...editingExpense.participants, m]
                                  : editingExpense.participants.filter((x) => x !== m),
                              })
                            }
                          />
                          {checked ? '✓ ' : ''}{m}
                        </label>
                      );
                    })}
                  </div>
                )}

                {editingExpense.type === 'ratio' && (() => {
                  const totalRatio = activeTrip.members.reduce((s, m) => s + (Math.max(0, parseFloat(editingExpense.ratios[m] || '0') || 0)), 0);
                  const totalAmt = Number(editingExpense.amount) || 0;
                  return (
                    <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                      {activeTrip.members.map((m) => {
                        const r = Math.max(0, parseFloat(editingExpense.ratios[m] || '0') || 0);
                        const share = totalRatio > 0 && totalAmt > 0 ? Math.round((r / totalRatio) * totalAmt) : 0;
                        return (
                          <div
                            key={m}
                            className={`rounded-xl border transition flex items-stretch overflow-hidden ${r > 0 ? 'bg-white border-emerald-400' : 'bg-white border-slate-200'}`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                const next = Number((r + 1).toFixed(2));
                                setEditingExpense((prev) => prev ? { ...prev, ratios: { ...prev.ratios, [m]: String(next) } } : null);
                              }}
                              className="flex-1 p-2.5 text-left active:bg-emerald-50 transition min-w-0"
                              title="Ketuk untuk +1 porsi"
                            >
                              <div className="text-sm font-bold text-slate-800 truncate">{renderMemberLabel(m)}</div>
                              <div className="text-xs text-slate-500 mt-0.5 tabular-nums truncate">{share > 0 ? formatRp(share) : 'Ketuk +1'}</div>
                            </button>
                            <div className="flex flex-col border-l border-slate-100 shrink-0">
                              <button
                                type="button"
                                onClick={() => openKeypad(`Porsi — ${m}`, editingExpense.ratios[m] || '', 'ratio', (v) => setEditingExpense((prev) => prev ? { ...prev, ratios: { ...prev.ratios, [m]: v } } : null))}
                                className="flex-1 px-2.5 text-sm font-bold text-emerald-700 bg-emerald-50/60 hover:bg-emerald-100 tabular-nums"
                                title="Edit manual / desimal"
                              >
                                {r || 0}
                              </button>
                              {r > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = Math.max(0, Number((r - 1).toFixed(2)));
                                    setEditingExpense((prev) => prev ? { ...prev, ratios: { ...prev.ratios, [m]: next === 0 ? '' : String(next) } } : null);
                                  }}
                                  className="px-2.5 py-0.5 text-xs font-bold text-rose-600 bg-rose-50/70 hover:bg-rose-100 border-t border-slate-100"
                                  title="Kurangi 1"
                                >
                                  −
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}

                {editingExpense.type === 'exact' && (() => {
                  const totalAmt = Math.round(Number(editingExpense.amount) || 0);
                  const sumExact = activeTrip.members.reduce((s, m) => s + Math.max(0, Math.round(Number(editingExpense.exact[m] || '0') || 0)), 0);
                  const diff = totalAmt - sumExact;
                  return (
                    <div className="space-y-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-600">Selisih:</span>
                        <span className={`font-bold ${totalAmt > 0 && diff === 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
                          {totalAmt > 0 && diff === 0 ? 'Pas!' : diff > 0 ? `Sisa ${formatRp(diff)}` : `Lebih ${formatRp(Math.abs(diff))}`}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {activeTrip.members.map((m) => {
                          const val = Math.max(0, Math.round(Number(editingExpense.exact[m] || '0') || 0));
                          return (
                            <button
                              key={m}
                              type="button"
                              onClick={() => openKeypad(`Nominal — ${m}`, editingExpense.exact[m] || '', 'currency', (v) => setEditingExpense((prev) => prev ? { ...prev, exact: { ...prev.exact, [m]: v } } : null))}
                              className="p-2.5 rounded-xl bg-white border border-slate-200 text-left"
                            >
                              <span className="block text-sm font-bold text-slate-800">{renderMemberLabel(m)}</span>
                              <span className="block text-xs font-semibold text-emerald-700 mt-0.5 tabular-nums">{formatRp(val)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="space-y-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3">
                <p className="text-sm text-slate-600">
                  Pesanan ini bertipe <strong>Split Per Item</strong>. Jika nominal total diubah di atas, porsi tiap anggota disesuaikan proporsional otomatis.
                </p>
                <button
                  type="button"
                  onClick={() => openSplitForReedit(editingExpense)}
                  className="w-full py-3 px-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-sm font-bold flex items-center justify-center gap-2 hover:bg-emerald-100 transition"
                >
                  <Receipt className="w-4 h-4" /> Isi Ulang / Edit Rincian Split Bill
                </button>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingExpense(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-bold"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Custom In-App Numeric Keypad */}
      {keypad && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-[1px]" onClick={() => commitKeypad()}>
          <div
            className="w-full max-w-md bg-white rounded-t-3xl shadow-2xl border-t border-slate-200 p-4 pb-6 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 truncate">{keypad.label}</p>
                <p className="text-3xl font-bold text-slate-900 tabular-nums mt-0.5">
                  {keypad.mode === 'currency'
                    ? formatRp(Number(keypad.value || 0))
                    : keypad.mode === 'percent'
                    ? `${keypad.value || '0'}%`
                    : keypad.mode === 'ratio'
                    ? `${keypad.value || '0'} porsi`
                    : keypad.value || '0'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setKeypad(null)}
                className="p-2 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 select-none">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => pressKeypad(d)}
                  className="h-14 rounded-xl bg-slate-100 active:bg-slate-200 text-xl font-semibold text-slate-900 transition"
                >
                  {d}
                </button>
              ))}
              {keypad.mode === 'currency' ? (
                <button
                  type="button"
                  onClick={() => pressKeypad('000')}
                  className="h-14 rounded-xl bg-emerald-50 active:bg-emerald-100 text-lg font-bold text-emerald-700 transition"
                >
                  000
                </button>
              ) : keypad.mode === 'percent' || keypad.mode === 'ratio' ? (
                <button
                  type="button"
                  onClick={() => pressKeypad('.')}
                  className="h-14 rounded-xl bg-slate-100 active:bg-slate-200 text-xl font-bold text-slate-900 transition"
                >
                  .
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => pressKeypad('C')}
                  className="h-14 rounded-xl bg-rose-50 active:bg-rose-100 text-base font-bold text-rose-600 transition"
                >
                  C
                </button>
              )}
              <button
                type="button"
                onClick={() => pressKeypad('0')}
                className="h-14 rounded-xl bg-slate-100 active:bg-slate-200 text-xl font-semibold text-slate-900 transition"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => pressKeypad('BS')}
                className="h-14 rounded-xl bg-slate-100 active:bg-slate-200 text-lg font-semibold text-slate-700 transition"
              >
                ⌫
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={() => pressKeypad('C')}
                className="h-11 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 active:bg-slate-100"
              >
                Hapus Semua
              </button>
              <button
                type="button"
                onClick={() => commitKeypad()}
                className="col-span-2 h-11 rounded-xl bg-emerald-600 active:bg-emerald-700 text-base font-bold text-white shadow-sm"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
