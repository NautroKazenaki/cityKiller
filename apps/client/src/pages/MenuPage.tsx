import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  clearAuth,
  fetchMe,
  login as loginRequest,
  loadAuth,
  logout as logoutRequest,
  register as registerRequest,
  saveAuth,
  type StoredAuth
} from '@/lib/auth';
import { Rules } from '@/components/Rules';
import { Leaderboard } from '@/components/Leaderboard';
import { useNavigate } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { MAX_USERNAME_LENGTH, type PlayerRole } from '@citykiller/shared';
import { emitWithAck, SERVER_URL } from '@/lib/socket';
import { loadGuestName, saveGuestName, saveSession, unfinishedSessions } from '@/lib/session';
import { FONT, ICON, P } from '@/design/tokens';
import { Icon } from '@/components/game/sheet/Icon';
import { TEX, deskBackground, leatherBackground } from '@/design/textures';
import { MENU_ART } from '@/design/menuArt';

interface RoomAck {
  ok: boolean;
  error?: string;
  roomCode?: string;
  playerToken?: string;
  role?: PlayerRole;
}

interface HistoryEntry {
  id: string;
  roomCode: string;
  winner: PlayerRole | null;
  killsCount: number;
  turnNumber: number;
  updatedAt: string;
}

type Mode = 'bot' | 'create' | 'join';

/** Нож убийцы — собственный глиф, эмодзи в интерфейсе запрещены */
const KNIFE = 'M14 3l7 7-4 4-7-7zM10 8L3 15v6h6l7-7';

const ROLES = [
  {
    role: 'detective' as const,
    title: 'Детектив',
    art: MENU_ART.detective,
    desc: 'Допросы, жетоны, дедукция. Найти убийцу и мотив за пять ночей.',
    icon: ICON.eye,
    accent: 'oklch(0.62 0.12 250)',
    avBg: 'oklch(0.22 0.03 250)',
    shape: '5px',
    onBd: 'oklch(0.45 0.09 250)',
    onBg: 'oklch(0.24 0.035 250 / .6)',
    onShadow: '0 2px 0 oklch(0.3 0.06 250)',
    onTitle: 'oklch(0.93 0.03 250)',
    onDesc: 'oklch(0.74 0.03 250)'
  },
  {
    role: 'killer' as const,
    title: 'Убийца',
    art: MENU_ART.killer,
    desc: 'Пугать, лгать и убивать по своему мотиву. Пять жертв — победа.',
    icon: KNIFE,
    accent: 'oklch(0.58 0.16 27)',
    avBg: 'oklch(0.2 0.02 27)',
    shape: '9999px',
    onBd: 'oklch(0.45 0.1 27)',
    onBg: 'oklch(0.24 0.04 27 / .6)',
    onShadow: '0 2px 0 oklch(0.3 0.07 27)',
    onTitle: 'oklch(0.93 0.05 30)',
    onDesc: 'oklch(0.76 0.05 30)'
  }
];

/** Дате в меню хватает «сегодня 14:20» или «21 дек.» */
function whenPlayed(ms: number): string {
  const d = new Date(ms);
  const today = d.toDateString() === new Date().toDateString();
  return today
    ? `сегодня ${d.toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })}`
    : d.toLocaleDateString('ru', { day: 'numeric', month: 'short' });
}

function onResize(notify: () => void) {
  window.addEventListener('resize', notify);
  return () => window.removeEventListener('resize', notify);
}

export function MenuPage() {
  const navigate = useNavigate();
  // телефон — одна колонка; низкое окно (ноутбук 1366×768) — папка плотнее, чтобы
  // кнопка «Играть» была видна без прокрутки
  const vw = useSyncExternalStore(onResize, () => window.innerWidth);
  const vh = useSyncExternalStore(onResize, () => window.innerHeight);
  const phone = vw < 1060;
  const narrow = vw < 560;
  const [unfinished] = useState(() => unfinishedSessions());
  // строки «Продолжить дело» занимают место — с ними плотная вёрстка нужна раньше
  const low = phone || vh < 860 + unfinished.length * 60;
  const [username, setUsername] = useState(loadGuestName);
  const [role, setRole] = useState<PlayerRole>('detective');
  const [mode, setMode] = useState<Mode>('bot');
  const [joinCode, setJoinCode] = useState('');
  const [panel, setPanel] = useState<'rules' | 'leaders' | 'archive'>('rules');
  const [error, setError] = useState<string | null>(null);

  // аккаунт: с ним партии против людей идут в кабинет, а имя в игре — логин
  const [auth, setAuth] = useState<StoredAuth | null>(() => loadAuth());
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authLogin, setAuthLogin] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // сохранённый вход мог протухнуть (выход на другом устройстве, новая база)
  useEffect(() => {
    if (!auth) return;
    fetchMe(auth.token).catch(e => {
      if ((e as { status?: number }).status === 401) {
        clearAuth();
        setAuth(null);
      }
    });
    // проверяем один раз при открытии меню
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submitAuth = async () => {
    if (!authLogin.trim() || !authPassword) {
      setAuthError('Введите логин и пароль');
      return;
    }
    setAuthBusy(true);
    try {
      const result =
        authMode === 'login'
          ? await loginRequest(authLogin.trim(), authPassword)
          : await registerRequest(authLogin.trim(), authPassword);
      saveAuth(result);
      setAuth(result);
      setAuthOpen(false);
      setAuthPassword('');
      setAuthError(null);
      setError(null);
    } catch (e) {
      setAuthError((e as Error).message);
    } finally {
      setAuthBusy(false);
    }
  };

  const signOut = () => {
    if (auth) void logoutRequest(auth.token);
    clearAuth();
    setAuth(null);
  };

  const playerName = auth ? auth.user.login : username.trim();

  const history = useQuery({
    queryKey: ['games'],
    queryFn: async (): Promise<HistoryEntry[]> => {
      const res = await fetch(`${SERVER_URL}/games`);
      if (!res.ok) throw new Error('Сервер недоступен');
      return res.json();
    },
    retry: false
  });

  const go = (ack: RoomAck, fallbackRole: PlayerRole) => {
    if (!auth) saveGuestName(playerName);
    saveSession({
      roomCode: ack.roomCode!,
      playerToken: ack.playerToken!,
      role: ack.role ?? fallbackRole,
      username: playerName
    });
    void navigate({ to: '/game/$roomCode', params: { roomCode: ack.roomCode! } });
  };

  /** Сервер отверг вход: сбрасываем его, чтобы игрок не думал, что партия считается */
  const failed = (ack: RoomAck, fallback: string) => {
    if (ack.error?.includes('войдите заново')) {
      clearAuth();
      setAuth(null);
    }
    setError(ack.error ?? fallback);
  };

  const openCase = async () => {
    if (!playerName) {
      setError('Представьтесь: без имени дело не открыть');
      return;
    }
    const identity = { username: playerName, authToken: auth?.token };
    if (mode === 'join') {
      if (!joinCode.trim()) {
        setError('Введите код дела');
        return;
      }
      const ack = await emitWithAck<RoomAck>('room:join', {
        roomCode: joinCode.trim().toUpperCase(),
        ...identity
      });
      if (!ack.ok || !ack.roomCode || !ack.playerToken || !ack.role) {
        failed(ack, 'Не удалось подключиться');
        return;
      }
      go(ack, role);
      return;
    }

    const ack = await emitWithAck<RoomAck>('room:create', {
      ...identity,
      role,
      withBot: mode === 'bot'
    });
    if (!ack.ok || !ack.roomCode || !ack.playerToken) {
      failed(ack, 'Не удалось открыть дело');
      return;
    }
    go(ack, role);
  };

  const smallButton = (on = false): React.CSSProperties => ({
    height: 30,
    padding: '0 11px',
    borderRadius: 3,
    border: `1px solid ${on ? 'oklch(0.48 0.1 76)' : 'oklch(0.32 0.016 55)'}`,
    background: on ? 'oklch(0.3 0.05 78)' : 'transparent',
    color: on ? 'oklch(0.92 0.05 82)' : 'oklch(0.72 0.014 80)',
    fontFamily: FONT.mono,
    fontSize: 11,
    letterSpacing: '0.07em',
    cursor: 'pointer'
  });

  const fieldStyle: React.CSSProperties = {
    width: '100%',
    boxSizing: 'border-box',
    height: 42,
    borderRadius: 4,
    border: '1px solid oklch(0.32 0.016 55)',
    background: 'oklch(0.16 0.011 55)',
    padding: '0 14px',
    fontSize: 14.5,
    color: 'oklch(0.9 0.012 80)',
    fontFamily: FONT.sans
  };

  /** Enter в поле — то же, что кнопка «Играть» */
  const submitOnEnter = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') void openCase();
  };

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        overflowX: 'hidden',
        overflowY: 'auto',
        // ключевой арт: детектив под фонарём справа, левая тёмная треть — под папку дела
        background: MENU_ART.hero
          ? `linear-gradient(90deg, oklch(0.12 0.01 55 / .94) 0%, oklch(0.12 0.01 55 / .78) 36%, oklch(0.12 0.01 55 / .2) 66%, oklch(0.12 0.01 55 / 0) 82%), url(${MENU_ART.hero}) right center / cover no-repeat, oklch(0.155 0.011 55)`
          : deskBackground(),
        fontFamily: FONT.sans,
        color: P.ink,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: MENU_ART.hero ? 'flex-start' : 'center',
        paddingTop: narrow ? 26 : phone ? 40 : low ? 20 : 28,
        paddingRight: narrow ? 12 : 28,
        paddingBottom: 24,
        paddingLeft: narrow ? 12 : MENU_ART.hero && !phone ? 'max(28px, 4.5vw)' : 28,
        boxSizing: 'border-box'
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: phone ? 'column' : 'row',
          gap: phone ? 34 : 46,
          alignItems: 'flex-start',
          width: phone ? '100%' : undefined,
          maxWidth: phone ? 512 : undefined,
          margin: phone ? '0 auto' : undefined,
          marginTop: phone ? undefined : low ? 22 : 34
        }}
      >
        {/* ===== ОБЛОЖКА ДЕЛА ===== */}
        {/* под тёмным листом — раскрытая картонная папка: язычок сверху, края и скрепка по бокам */}
        <div style={{ position: 'relative', flexShrink: 0, width: phone ? '100%' : undefined }}>
        {TEX.folder && (
          <div
            aria-hidden
            style={{
              position: 'absolute',
              inset: narrow ? '-24px -8px -14px -8px' : low ? '-38px -26px -18px -30px' : '-52px -26px -30px -30px',
              background: `url(${TEX.folder}) center / 100% 100% no-repeat`,
              transform: 'rotate(1.4deg)',
              filter: 'brightness(.8) saturate(.9) drop-shadow(0 28px 36px rgba(0,0,0,.65))',
              pointerEvents: 'none'
            }}
          />
        )}
        <div
          style={{
            width: phone ? '100%' : 512,
            minHeight: low ? undefined : 660,
            flexShrink: 0,
            position: 'relative',
            overflow: 'hidden',
            borderRadius: 6,
            background: 'linear-gradient(180deg, oklch(0.2 0.012 55), oklch(0.155 0.011 55))',
            boxShadow: '0 30px 70px -20px rgba(0,0,0,.8), 0 0 0 1px oklch(0.3 0.015 55)',
            display: 'flex',
            flexDirection: 'column',
            padding: narrow ? '18px 16px' : low ? '20px 32px 16px' : 36,
            boxSizing: 'border-box'
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: -140,
              width: 520,
              height: 420,
              transform: 'translateX(-50%)',
              background:
                'radial-gradient(ellipse 50% 50% at 50% 50%, oklch(0.78 0.07 78 / .16), transparent 70%)',
              animation: 'ck-lamp 6s ease-in-out infinite',
              pointerEvents: 'none'
            }}
          />

          <div style={{ position: 'relative' }}>
            <div
              style={{
                fontFamily: FONT.mono,
                fontSize: 11,
                letterSpacing: '0.29em',
                color: 'oklch(0.58 0.014 80)'
              }}
            >
              ГОРОД СПИТ · УБИЙЦА НЕТ
            </div>
            <h1
              style={{
                margin: low ? '6px 0 0' : '14px 0 0',
                fontFamily: FONT.display,
                fontSize: low ? 50 : 80,
                fontWeight: 800,
                lineHeight: 0.85,
                textTransform: 'uppercase',
                color: P.gold
              }}
            >
              City
              {low ? ' ' : <br />}
              Killer
            </h1>
            <div style={{ marginTop: 14, display: low ? 'none' : 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ height: 1, width: 44, background: 'oklch(0.34 0.016 55)' }} />
              <span
                style={{
                  fontFamily: FONT.mono,
                  fontSize: 11,
                  letterSpacing: '0.15em',
                  color: 'oklch(0.62 0.014 80)'
                }}
              >
                ДЕТЕКТИВ ПРОТИВ УБИЙЦЫ
              </span>
            </div>
          </div>

          {/* недоигранные партии: вкладку закрыли, но дело ещё открыто */}
          {unfinished.length > 0 && (
            <div style={{ position: 'relative', marginTop: low ? 14 : 24, display: 'flex', flexDirection: 'column', gap: 7 }}>
              {unfinished.map(s => (
                <button
                  key={s.roomCode}
                  onClick={() => void navigate({ to: '/game/$roomCode', params: { roomCode: s.roomCode } })}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    minHeight: 42,
                    padding: '6px 14px',
                    borderRadius: 4,
                    border: '1px solid oklch(0.48 0.1 76)',
                    background: 'oklch(0.26 0.04 78 / .7)',
                    color: 'oklch(0.94 0.04 82)',
                    fontSize: 14,
                    fontWeight: 600,
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                >
                  <span style={{ flex: 1, minWidth: 0 }}>Продолжить дело {s.roomCode}</span>
                  <span style={{ fontSize: 12.5, fontWeight: 400, color: 'oklch(0.78 0.03 80)', whiteSpace: 'nowrap' }}>
                    {s.role === 'detective' ? 'детектив' : 'убийца'} · {whenPlayed(s.savedAt!)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* выбор роли */}
          <div
            style={{
              position: 'relative',
              marginTop: low ? 14 : 34,
              display: 'flex',
              flexDirection: 'column',
              gap: low ? 8 : 10,
              opacity: mode === 'join' ? 0.45 : 1,
              transition: 'opacity .18s ease'
            }}
          >
            {ROLES.map(r => {
              const on = role === r.role && mode !== 'join';
              return (
                <button
                  key={r.role}
                  aria-pressed={on}
                  onClick={() => {
                    setRole(r.role);
                    if (mode === 'join') setMode('create');
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    padding: narrow ? '10px 12px' : low ? '10px 16px' : '16px 18px',
                    borderRadius: 5,
                    border: `1px solid ${on ? r.onBd : 'oklch(0.3 0.015 55)'}`,
                    background: on ? r.onBg : 'transparent',
                    cursor: 'pointer',
                    textAlign: 'left',
                    boxShadow: on ? r.onShadow : 'none',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                >
                  {/* иллюстрация роли справа, растворяется к тексту */}
                  {r.art && (
                    <div
                      aria-hidden
                      style={{
                        position: 'absolute',
                        top: 0,
                        right: 0,
                        bottom: 0,
                        width: '46%',
                        background: `url(${r.art}) center / cover no-repeat`,
                        WebkitMaskImage: 'linear-gradient(90deg, transparent 10%, #000 72%)',
                        maskImage: 'linear-gradient(90deg, transparent 10%, #000 72%)',
                        opacity: on ? 0.9 : 0.4,
                        filter: on ? 'none' : 'grayscale(.6)',
                        transition: 'opacity .18s ease, filter .18s ease',
                        pointerEvents: 'none'
                      }}
                    />
                  )}
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      flexShrink: 0,
                      borderRadius: r.shape,
                      background: r.avBg,
                      border: `2.5px solid ${r.accent}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Icon path={r.icon} color={r.accent} size={22} width={2} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0, maxWidth: r.art ? 232 : undefined, position: 'relative' }}>
                    <div
                      style={{
                        fontFamily: FONT.display,
                        fontSize: 26,
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        lineHeight: 1,
                        color: on ? r.onTitle : 'oklch(0.8 0.012 80)'
                      }}
                    >
                      {r.title}
                    </div>
                    <div
                      style={{
                        fontSize: 12.5,
                        lineHeight: 1.45,
                        color: on ? r.onDesc : 'oklch(0.62 0.014 80)',
                        marginTop: low ? 3 : 5
                      }}
                    >
                      {r.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* режим и вход */}
          <div
            style={{
              position: 'relative',
              marginTop: low ? 10 : 18,
              display: 'flex',
              flexDirection: 'column',
              gap: low ? 8 : 10
            }}
          >
            <div style={{ display: 'flex', gap: narrow ? 6 : 9 }}>
              {(
                [
                  { key: 'bot' as const, label: 'ПРОТИВ БОТА' },
                  { key: 'create' as const, label: 'ПО СЕТИ' },
                  { key: 'join' as const, label: 'ПО КОДУ' }
                ]
              ).map(m => {
                const on = mode === m.key;
                return (
                  <button
                    key={m.key}
                    aria-pressed={on}
                    onClick={() => setMode(m.key)}
                    style={{
                      flex: 1,
                      height: 38,
                      borderRadius: 4,
                      border: `1px solid ${on ? 'oklch(0.48 0.1 76)' : 'oklch(0.3 0.015 55)'}`,
                      background: on ? 'oklch(0.3 0.05 78)' : 'transparent',
                      color: on ? 'oklch(0.92 0.05 82)' : 'oklch(0.66 0.014 80)',
                      fontFamily: FONT.mono,
                      fontSize: 11,
                      letterSpacing: '0.11em',
                      cursor: 'pointer'
                    }}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>

            {auth ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  height: 46,
                  padding: '0 8px 0 15px',
                  borderRadius: 4,
                  border: '1px solid oklch(0.4 0.08 78)',
                  background: 'oklch(0.22 0.03 78 / .5)'
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: FONT.mono, fontSize: 11, letterSpacing: '0.05em', color: 'oklch(0.62 0.014 80)' }}>
                    ВЫ ВОШЛИ КАК
                  </div>
                  <div
                    style={{
                      fontSize: 15,
                      fontWeight: 600,
                      color: P.gold,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {auth.user.login}
                  </div>
                </div>
                <button onClick={() => void navigate({ to: '/profile' })} style={smallButton(true)}>
                  КАБИНЕТ
                </button>
                <button onClick={signOut} style={smallButton()}>
                  ВЫЙТИ
                </button>
              </div>
            ) : (
              <>
                <input
                  placeholder="Ваше имя"
                  aria-label="Ваше имя"
                  autoComplete="nickname"
                  onKeyDown={submitOnEnter}
                  maxLength={MAX_USERNAME_LENGTH}
                  value={username}
                  onChange={e => {
                    setUsername(e.target.value);
                    setError(null);
                  }}
                  style={{ ...fieldStyle, height: 46, fontSize: 15, padding: '0 15px' }}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ flex: 1, fontSize: 12, lineHeight: 1.45, color: 'oklch(0.6 0.014 80)' }}>
                    Гостем статистика не ведётся. Войдите — и партии против людей попадут в кабинет.
                  </span>
                  <button onClick={() => setAuthOpen(v => !v)} style={smallButton(authOpen)}>
                    ВХОД
                  </button>
                </div>
                {authOpen && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      padding: 12,
                      borderRadius: 4,
                      border: '1px solid oklch(0.32 0.016 55)',
                      background: 'oklch(0.19 0.012 55)'
                    }}
                  >
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        onClick={() => {
                          setAuthMode('login');
                          setAuthError(null);
                        }}
                        style={{ ...smallButton(authMode === 'login'), flex: 1 }}
                      >
                        ВХОД
                      </button>
                      <button
                        onClick={() => {
                          setAuthMode('register');
                          setAuthError(null);
                        }}
                        style={{ ...smallButton(authMode === 'register'), flex: 1 }}
                      >
                        РЕГИСТРАЦИЯ
                      </button>
                    </div>
                    <input
                      placeholder="Логин"
                      aria-label="Логин"
                      autoComplete="username"
                      value={authLogin}
                      onChange={e => {
                        setAuthLogin(e.target.value);
                        setAuthError(null);
                      }}
                      style={fieldStyle}
                    />
                    <input
                      placeholder={authMode === 'register' ? 'Пароль · от 6 символов' : 'Пароль'}
                      aria-label="Пароль"
                      type="password"
                      autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                      value={authPassword}
                      onChange={e => {
                        setAuthPassword(e.target.value);
                        setAuthError(null);
                      }}
                      onKeyDown={e => {
                        if (e.key === 'Enter') void submitAuth();
                      }}
                      style={fieldStyle}
                    />
                    <button
                      onClick={() => void submitAuth()}
                      disabled={authBusy}
                      style={{
                        height: 40,
                        borderRadius: 4,
                        border: '1px solid oklch(0.5 0.1 76)',
                        background: 'oklch(0.32 0.06 78)',
                        color: 'oklch(0.94 0.05 82)',
                        fontFamily: FONT.mono,
                        fontSize: 11,
                        letterSpacing: '0.16em',
                        cursor: authBusy ? 'wait' : 'pointer'
                      }}
                    >
                      {authMode === 'login' ? 'ВОЙТИ' : 'СОЗДАТЬ АККАУНТ'}
                    </button>
                    {authError && (
                      <p style={{ margin: 0, fontSize: 12.5, color: 'oklch(0.85 0.1 30)' }}>{authError}</p>
                    )}
                  </div>
                )}
              </>
            )}

            {mode === 'join' && (
              <input
                placeholder="КОД ДЕЛА"
                aria-label="Код дела"
                onKeyDown={submitOnEnter}
                value={joinCode}
                maxLength={5}
                onChange={e => {
                  setJoinCode(e.target.value.toUpperCase());
                  setError(null);
                }}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  height: 46,
                  borderRadius: 4,
                  border: '1px solid oklch(0.32 0.016 55)',
                  background: 'oklch(0.16 0.011 55)',
                  padding: '0 15px',
                  fontFamily: FONT.mono,
                  fontSize: 18,
                  letterSpacing: '0.3em',
                  color: P.gold
                }}
              />
            )}

            {mode === 'bot' && (
              <p
                style={{
                  margin: 0,
                  fontSize: 12,
                  lineHeight: 1.5,
                  color: 'oklch(0.66 0.014 80)'
                }}
              >
                {role === 'detective'
                  ? 'Убийцу ведёт сервер: он выбирает жертву по своему мотиву, пугает жителей и лжёт на допросах.'
                  : 'Детектива ведёт сервер: он допрашивает тех, чей ответ сильнее всего сужает круг, сверяет ответы и кладёт жетоны на главных подозреваемых.'}
              </p>
            )}

            <button
              onClick={openCase}
              style={{
                width: '100%',
                height: low ? 48 : 54,
                flexShrink: 0,
                borderRadius: 4,
                border: 'none',
                background: 'linear-gradient(180deg, oklch(0.76 0.12 78), oklch(0.66 0.12 76))',
                color: 'oklch(0.2 0.05 60)',
                fontFamily: FONT.display,
                fontSize: 24,
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.09em',
                cursor: 'pointer',
                boxShadow: '0 3px 0 oklch(0.5 0.1 72)'
              }}
            >
              {mode === 'join' ? 'Войти в дело' : mode === 'bot' ? 'Играть против бота' : 'Открыть дело'}
            </button>

            {error && (
              <p role="alert" style={{ margin: 0, fontSize: 12.5, color: 'oklch(0.85 0.1 30)' }}>{error}</p>
            )}
          </div>

          <div style={{ flex: 1, minHeight: low ? 10 : 18 }} />

          <div
            style={{
              position: 'relative',
              fontFamily: FONT.mono,
              fontSize: 11,
              letterSpacing: '0.06em',
              color: 'oklch(0.48 0.014 80)',
              display: low ? 'none' : 'flex',
              justifyContent: 'space-between'
            }}
          >
            <span>ПОСЛЕДНИЕ СВОДКИ · {history.data?.length ?? 0}</span>
            <span>4 × 4 КВАРТАЛА · 20 ЖИТЕЛЕЙ</span>
          </div>
        </div>
        </div>

        {/* ===== ПРАВИЛА / АРХИВ ДЕЛ ===== */}
        <div
          style={{
            width: phone ? '100%' : 420,
            // фиксируем, а не minHeight: иначе длинный текст правил распирает
            // панель и правый столбец уезжает ниже левого
            height: phone ? 520 : low ? Math.max(520, vh - 84) : 660,
            flexShrink: 0,
            borderRadius: 6,
            background: leatherBackground(),
            border: '1px solid oklch(0.3 0.015 55)',
            boxShadow: '0 1px 0 oklch(0.4 0.02 55 / .22) inset, 0 10px 24px -12px rgba(0,0,0,.7)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}
        >
          <div
            style={{
              display: 'flex',
              flexShrink: 0,
              borderBottom: '1px solid oklch(0.28 0.015 55)'
            }}
          >
            {(
              [
                { id: 'rules', label: 'ПРАВИЛА' },
                { id: 'leaders', label: 'РЕЙТИНГ' },
                { id: 'archive', label: `АРХИВ · ${history.data?.length ?? 0}` }
              ] as const
            ).map(t => {
              const on = t.id === panel;
              return (
                <button
                  key={t.id}
                  aria-pressed={on}
                  onClick={() => setPanel(t.id)}
                  style={{
                    flex: 1,
                    height: 42,
                    border: 'none',
                    borderBottom: `2px solid ${on ? P.gold : 'transparent'}`,
                    background: on ? 'oklch(0.245 0.015 60)' : 'transparent',
                    color: on ? P.gold : 'oklch(0.56 0.014 80)',
                    fontFamily: FONT.mono,
                    fontSize: 11,
                    letterSpacing: '0.15em',
                    cursor: 'pointer'
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {panel === 'rules' && (
            <div style={{ flex: 1, minHeight: 0 }}>
              <Rules withMatch />
            </div>
          )}

          {panel === 'leaders' && (
            <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '16px 15px 20px' }}>
              <Leaderboard me={auth?.user.login ?? null} />
            </div>
          )}

          <div style={{ flex: 1, overflowY: 'auto', display: panel === 'archive' ? 'block' : 'none' }}>
            {history.isLoading && (
              <p style={{ margin: 0, padding: 15, fontSize: 12.5, color: 'oklch(0.6 0.014 80)' }}>
                Загрузка...
              </p>
            )}
            {history.isError && (
              <p style={{ margin: 0, padding: 15, fontSize: 12.5, color: 'oklch(0.6 0.014 80)' }}>
                Сервер недоступен — сводки появятся после его запуска.
              </p>
            )}
            {history.data?.length === 0 && (
              <p style={{ margin: 0, padding: 15, fontSize: 12.5, color: 'oklch(0.6 0.014 80)' }}>
                В городе пока тихо. Дел не заводили.
              </p>
            )}
            {history.data?.map(game => {
              const look =
                game.winner === 'detective'
                  ? { label: 'РАСКРЫТО', fg: 'oklch(0.8 0.1 150)', accent: 'oklch(0.5 0.12 150)' }
                  : game.winner === 'killer'
                    ? { label: 'УБИЙЦА УШЁЛ', fg: 'oklch(0.82 0.1 30)', accent: P.blood }
                    : { label: 'В РАБОТЕ', fg: 'oklch(0.66 0.014 80)', accent: 'oklch(0.32 0.016 55)' };
              return (
                <div
                  key={game.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 11,
                    padding: '10px 15px',
                    borderBottom: '1px solid oklch(0.26 0.014 55)',
                    borderLeft: `2px solid ${look.accent}`
                  }}
                >
                  <span
                    style={{
                      fontFamily: FONT.mono,
                      fontSize: 11,
                      letterSpacing: '0.14em',
                      color: P.gold,
                      flexShrink: 0
                    }}
                  >
                    {game.roomCode}
                  </span>
                  <span
                    style={{
                      fontFamily: FONT.mono,
                      fontSize: 11,
                      letterSpacing: '0.02em',
                      color: look.fg,
                      flexShrink: 0
                    }}
                  >
                    {look.label}
                  </span>
                  <span
                    style={{
                      marginLeft: 'auto',
                      fontFamily: FONT.mono,
                      fontSize: 11,
                      color: 'oklch(0.55 0.014 80)',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    жертв {game.killsCount} · ход {game.turnNumber}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
