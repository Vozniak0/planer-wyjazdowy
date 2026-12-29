import type { TripBundle } from "@/types/trip";
import { buildEqualSplits } from "@/lib/expenses/simplifyDebts";

function addDaysIso(base: Date, days: number): string {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function createMazurySeed(): TripBundle {
  const now = new Date();
  const day1 = addDaysIso(now, 14);
  const day2 = addDaysIso(now, 15);
  const day3 = addDaysIso(now, 16);
  const tripId = "mazury-2026";
  const createdAt = now.toISOString();

  const pAnia = "p-ania";
  const pMarek = "p-marek";
  const pKasia = "p-kasia";
  const pTomek = "p-tomek";
  const pOla = "p-ola";
  const pJan = "p-jan";
  const allIds = [pAnia, pMarek, pKasia, pTomek, pOla, pJan];

  return {
    trip: {
      id: tripId,
      title: "Mazury 2026",
      description: "Długi weekend nad jeziorem Niegocin — domek, żagle i grill.",
      start_date: day1,
      end_date: day3,
      currency: "PLN",
      invite_code: "MAZURY",
      owner_id: null,
      created_at: createdAt,
    },
    participants: [
      { id: pAnia, trip_id: tripId, user_id: null, display_name: "Ania", guest_token: null, role: "owner", created_at: createdAt },
      { id: pMarek, trip_id: tripId, user_id: null, display_name: "Marek", guest_token: null, role: "member", created_at: createdAt },
      { id: pKasia, trip_id: tripId, user_id: null, display_name: "Kasia", guest_token: null, role: "member", created_at: createdAt },
      { id: pTomek, trip_id: tripId, user_id: null, display_name: "Tomek", guest_token: null, role: "member", created_at: createdAt },
      { id: pOla, trip_id: tripId, user_id: null, display_name: "Ola", guest_token: null, role: "member", created_at: createdAt },
      { id: pJan, trip_id: tripId, user_id: null, display_name: "Jan", guest_token: null, role: "member", created_at: createdAt },
    ],
    schedule: [
      {
        id: "s-1",
        trip_id: tripId,
        day_date: day1,
        time_slot: "09:30",
        title: "Wyjazd z Warszawy",
        location: "Stacja Orlen, Marki",
        notes: "Jedziemy na dwa auta (Marek i Jan).",
        sort_order: 0,
        created_by: pAnia,
        created_at: createdAt,
      },
      {
        id: "s-2",
        trip_id: tripId,
        day_date: day1,
        time_slot: "13:00",
        title: "Zakwaterowanie w domku",
        location: "Giżycko, ul. Jeziorna 12",
        notes: "Klucze w skrytce przy furtce, kod 4821.",
        sort_order: 1,
        created_by: pAnia,
        created_at: createdAt,
      },
      {
        id: "s-3",
        trip_id: tripId,
        day_date: day1,
        time_slot: "15:30",
        title: "Spacer nad molo i zakupy",
        location: "Port Ekomarina",
        notes: "Węgiel na grilla, napoje i śniadanie.",
        sort_order: 2,
        created_by: pKasia,
        created_at: createdAt,
      },
      {
        id: "s-4",
        trip_id: tripId,
        day_date: day1,
        time_slot: "19:00",
        title: "Ognisko i grill",
        location: "Pomost przy domku",
        notes: "Każdy przynosi coś z tabeli grillowej.",
        sort_order: 3,
        created_by: pTomek,
        created_at: createdAt,
      },
      {
        id: "s-5",
        trip_id: tripId,
        day_date: day2,
        time_slot: "10:00",
        title: "Rejs łódką po Niegocinie",
        location: "Marina Stranda",
        notes: "Czarter opłacony do 16:00.",
        sort_order: 0,
        created_by: pMarek,
        created_at: createdAt,
      },
      {
        id: "s-6",
        trip_id: tripId,
        day_date: day2,
        time_slot: "19:30",
        title: "Wspólna kolacja",
        location: "Do ustalenia w ankiecie",
        notes: "",
        sort_order: 1,
        created_by: pOla,
        created_at: createdAt,
      },
      {
        id: "s-7",
        trip_id: tripId,
        day_date: day3,
        time_slot: "11:00",
        title: "Wymeldowanie i powrót",
        location: "Domek",
        notes: "Sprzątamy kuchnię przed oddaniem kluczy.",
        sort_order: 0,
        created_by: pAnia,
        created_at: createdAt,
      },
    ],
    expenses: [
      {
        id: "e-1",
        trip_id: tripId,
        title: "Zaliczka za domek",
        amount_cents: 150000,
        paid_by: pAnia,
        split_type: "equal",
        expense_date: addDaysIso(now, -5),
        created_at: createdAt,
        splits: buildEqualSplits(150000, allIds).map((s, idx) => ({
          id: `es-1-${idx}`,
          expense_id: "e-1",
          ...s,
        })),
      },
      {
        id: "e-2",
        trip_id: tripId,
        title: "Czarter łódki (sobota)",
        amount_cents: 66000,
        paid_by: pMarek,
        split_type: "equal",
        expense_date: addDaysIso(now, -2),
        created_at: createdAt,
        splits: buildEqualSplits(66000, allIds).map((s, idx) => ({
          id: `es-2-${idx}`,
          expense_id: "e-2",
          ...s,
        })),
      },
      {
        id: "e-3",
        trip_id: tripId,
        title: "Zakupy na grilla i napoje",
        amount_cents: 32000,
        paid_by: pKasia,
        split_type: "equal",
        expense_date: addDaysIso(now, -1),
        created_at: createdAt,
        splits: buildEqualSplits(32000, allIds).map((s, idx) => ({
          id: `es-3-${idx}`,
          expense_id: "e-3",
          ...s,
        })),
      },
    ],
    settlements: [],
    polls: [
      {
        id: "poll-1",
        trip_id: tripId,
        question: "Gdzie jemy kolację w sobotę?",
        allow_multiple: false,
        is_closed: false,
        created_by: pAnia,
        created_at: createdAt,
        options: [
          { id: "po-1", poll_id: "poll-1", label: "Tawerna Marina", sort_order: 0 },
          { id: "po-2", poll_id: "poll-1", label: "Pizza nad jeziorem", sort_order: 1 },
          { id: "po-3", poll_id: "poll-1", label: "Gotujemy w domku", sort_order: 2 },
        ],
        votes: [
          { id: "pv-1", poll_id: "poll-1", option_id: "po-1", participant_id: pAnia, created_at: createdAt },
          { id: "pv-2", poll_id: "poll-1", option_id: "po-1", participant_id: pMarek, created_at: createdAt },
          { id: "pv-3", poll_id: "poll-1", option_id: "po-1", participant_id: pOla, created_at: createdAt },
          { id: "pv-4", poll_id: "poll-1", option_id: "po-2", participant_id: pTomek, created_at: createdAt },
        ],
      },
      {
        id: "poll-2",
        trip_id: tripId,
        question: "O której wyjazd w piątek?",
        allow_multiple: false,
        is_closed: false,
        created_by: pMarek,
        created_at: createdAt,
        options: [
          { id: "po-4", poll_id: "poll-2", label: "08:30 rano", sort_order: 0 },
          { id: "po-5", poll_id: "poll-2", label: "09:30 rano", sort_order: 1 },
        ],
        votes: [
          { id: "pv-5", poll_id: "poll-2", option_id: "po-5", participant_id: pAnia, created_at: createdAt },
          { id: "pv-6", poll_id: "poll-2", option_id: "po-5", participant_id: pKasia, created_at: createdAt },
          { id: "pv-7", poll_id: "poll-2", option_id: "po-5", participant_id: pJan, created_at: createdAt },
          { id: "pv-8", poll_id: "poll-2", option_id: "po-4", participant_id: pMarek, created_at: createdAt },
        ],
      },
    ],
    checklistLists: [
      { id: "cl-1", trip_id: tripId, title: "Do zabrania", sort_order: 0, created_at: createdAt },
      { id: "cl-2", trip_id: tripId, title: "Zakupy", sort_order: 1, created_at: createdAt },
    ],
    checklistItems: [
      { id: "ci-1", list_id: "cl-1", trip_id: tripId, label: "Kurtka przeciwdeszczowa", is_done: true, assignee_id: null, sort_order: 0, created_at: createdAt },
      { id: "ci-2", list_id: "cl-1", trip_id: tripId, label: "Głośnik Bluetooth", is_done: true, assignee_id: pTomek, sort_order: 1, created_at: createdAt },
      { id: "ci-3", list_id: "cl-1", trip_id: tripId, label: "Planszówki", is_done: false, assignee_id: pOla, sort_order: 2, created_at: createdAt },
      { id: "ci-4", list_id: "cl-1", trip_id: tripId, label: "Apteczka i spray na komary", is_done: true, assignee_id: pKasia, sort_order: 3, created_at: createdAt },
      { id: "ci-5", list_id: "cl-2", trip_id: tripId, label: "Węgiel i podpałka", is_done: true, assignee_id: pMarek, sort_order: 0, created_at: createdAt },
      { id: "ci-6", list_id: "cl-2", trip_id: tripId, label: "Woda niegazowana (2 zgrzewki)", is_done: false, assignee_id: pJan, sort_order: 1, created_at: createdAt },
      { id: "ci-7", list_id: "cl-2", trip_id: tripId, label: "Kawa ziarnista", is_done: true, assignee_id: pAnia, sort_order: 2, created_at: createdAt },
      { id: "ci-8", list_id: "cl-2", trip_id: tripId, label: "Pieczywo i masło na śniadanie", is_done: false, assignee_id: null, sort_order: 3, created_at: createdAt },
    ],
    tables: [
      {
        id: "t-1",
        trip_id: tripId,
        title: "Kto co bierze na grilla",
        created_at: createdAt,
        columns: [
          { id: "col-person", table_id: "t-1", title: "Osoba", col_type: "person", sort_order: 0 },
          { id: "col-dish", table_id: "t-1", title: "Danie / rzecz", col_type: "text", sort_order: 1 },
          { id: "col-ready", table_id: "t-1", title: "Gotowe", col_type: "checkbox", sort_order: 2 },
        ],
        rows: [
          { id: "row-1", table_id: "t-1", sort_order: 0, cells: { "col-person": pAnia, "col-dish": "Sałatka grecka", "col-ready": true } },
          { id: "row-2", table_id: "t-1", sort_order: 1, cells: { "col-person": pMarek, "col-dish": "Kiełbaski i karkówka", "col-ready": true } },
          { id: "row-3", table_id: "t-1", sort_order: 2, cells: { "col-person": pKasia, "col-dish": "Hummus i warzywa", "col-ready": false } },
          { id: "row-4", table_id: "t-1", sort_order: 3, cells: { "col-person": pTomek, "col-dish": "Sos czosnkowy + bagietki", "col-ready": false } },
        ],
      },
      {
        id: "t-2",
        trip_id: tripId,
        title: "Podział aut",
        created_at: createdAt,
        columns: [
          { id: "col-driver", table_id: "t-2", title: "Kierowca", col_type: "person", sort_order: 0 },
          { id: "col-pass", table_id: "t-2", title: "Pasażerowie", col_type: "text", sort_order: 1 },
          { id: "col-bag", table_id: "t-2", title: "Bagażnik pełny", col_type: "checkbox", sort_order: 2 },
        ],
        rows: [
          { id: "row-5", table_id: "t-2", sort_order: 0, cells: { "col-driver": pMarek, "col-pass": "Ania, Kasia", "col-bag": false } },
          { id: "row-6", table_id: "t-2", sort_order: 1, cells: { "col-driver": pJan, "col-pass": "Ola, Tomek", "col-bag": true } },
        ],
      },
    ],
    notes: [
      {
        id: "n-1",
        trip_id: tripId,
        title: "Kod do furtki i Wi-Fi",
        content: "Furtka i skrytka na klucze: 4821.\nWi-Fi: MazuryDomek\nHasło: jezioro2026\n\nGospodarz (pan Piotr): 600 123 456.",
        is_pinned: true,
        author_id: pAnia,
        updated_at: createdAt,
        created_at: createdAt,
      },
      {
        id: "n-2",
        trip_id: tripId,
        title: "Warto wiedzieć przed rejsem",
        content: "Bierzemy buty z jasną podeszwą na łódkę. Kamizelki są na miejscu, nie trzeba zabierać.",
        is_pinned: false,
        author_id: pMarek,
        updated_at: createdAt,
        created_at: createdAt,
      },
      {
        id: "n-3",
        trip_id: tripId,
        title: "Parking przy marinie",
        content: "Darmowy parking znajduje się 200 m przed Ekomariną, po lewej stronie od sklepu żeglarskiego.",
        is_pinned: false,
        author_id: pJan,
        updated_at: createdAt,
        created_at: createdAt,
      },
    ],
  };
}
