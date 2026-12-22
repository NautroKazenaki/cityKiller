import { useNavigate, useParams } from '@tanstack/react-router';
import { MOTIVE_DESCRIPTORS } from '@citykiller/shared';
import { GROUP_LABELS } from '@/lib/labels';
import { useGameRoom } from '@/hooks/useGameRoom';
import { DetectiveScreen } from '@/components/game/DetectiveScreen';
import { KillerScreen } from '@/components/game/KillerScreen';
import { CenterCard, NoirButton } from '@/components/game/shell/CenterCard';
import { Lobby } from '@/components/game/shell/Lobby';
import { FinalDialog, type FinalRow, type VerdictRow } from '@/components/game/FinalDialog';
import { Stage } from '@/components/game/shell/Stage';
import { ConnectionVeil } from '@/components/game/shell/ConnectionVeil';
import { MorningPaper } from '@/components/game/MorningPaper';
import { PhaseCut } from '@/components/game/PhaseCut';
import { useGameAudio } from '@/hooks/useGameAudio';

export function GamePage() {
  const { roomCode } = useParams({ from: '/game/$roomCode' });
  return (
    <Stage>
      {/* другой код в адресе — другая партия: состояние экрана начинается заново */}
      <GameContent key={roomCode} roomCode={roomCode} />
    </Stage>
  );
}

function GameContent({ roomCode }: { roomCode: string }) {
  const room = useGameRoom(roomCode);
  const navigate = useNavigate();
  const toMenu = () => navigate({ to: '/' });
  useGameAudio(room.view);

  if (!room.session) {
    return (
      <CenterCard title="Нет доступа к делу">
        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'oklch(0.72 0.014 80)' }}>
          Данные сессии не найдены. Вернитесь в меню и войдите по коду комнаты.
        </p>
        <NoirButton label="В меню" onClick={toMenu} />
      </CenterCard>
    );
  }

  if (room.connectionError) {
    return (
      <CenterCard title="Ошибка подключения">
        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'oklch(0.85 0.1 30)' }}>
          {room.connectionError}
        </p>
        <NoirButton label="В меню" onClick={toMenu} />
      </CenterCard>
    );
  }

  // пока сервер не подтвердил вход — экран связи, а не мелькающее лобби
  if (!room.joined) {
    return <ConnectionVeil mode="connect" />;
  }

  const opponentRole = room.session.role === 'detective' ? 'killer' : 'detective';
  const opponentInfo = room.roomInfo?.players[opponentRole];

  // Лобби: ждём второго игрока
  if (!room.view) {
    return (
      <Lobby
        roomCode={room.session.roomCode}
        myRole={room.session.role}
        myName={room.session.username}
        opponentRole={opponentRole}
        opponentName={opponentInfo?.username ?? null}
      />
    );
  }

  const common = {
    sendCommand: room.sendCommand,
    actionError: room.actionError,
    roomCode: room.session.roomCode,
    myName: room.session.username,
    opponentConnected: opponentInfo?.connected ?? false,
    onMenu: toMenu
  };

  // Итоги для финального документа
  const view = room.view;
  const tokenAnswers = view.policeAnswers.length;
  // вопросы по жетонам — тоже вопросы: раньше в счёт шли только допросы жителей
  const questions = view.answers.length + tokenAnswers;
  const lastVictim = view.victims[view.victims.length - 1];

  // Разгадка: детективу её присылают только в финале, убийца знал её всю партию
  const reveal = view.role === 'detective' ? view.reveal : view.killer;
  const killerCitizen = reveal ? view.citizens.find(c => c.id === reveal.citizenId) : undefined;
  const trueMotive = reveal ? MOTIVE_DESCRIPTORS.find(m => m.id === reveal.motiveId) : undefined;

  // Сверка версии детектива с разгадкой: кого и какой мотив назвал — против того, что было
  const accusation = view.accusation;
  const namedMotive = accusation
    ? MOTIVE_DESCRIPTORS.find(m => m.id === accusation.motiveId)
    : undefined;
  const verdict: VerdictRow[] =
    accusation && killerCitizen && trueMotive
      ? [
          {
            label: 'УБИЙЦА',
            named: accusation.job,
            actual: `${killerCitizen.job} · ${GROUP_LABELS[killerCitizen.group]}`,
            correct: accusation.jobCorrect,
            namedCitizen: view.citizens.find(c => c.job === accusation.job),
            actualCitizen: killerCitizen
          },
          {
            label: 'МОТИВ',
            named: namedMotive?.title ?? accusation.motiveId,
            actual: trueMotive.title,
            correct: accusation.motiveCorrect
          }
        ]
      : [];

  const finalRows: FinalRow[] = [
    // при сверке убийца уже назван в ней — не повторяем
    ...(killerCitizen && verdict.length === 0
      ? [
          {
            label: 'УБИЙЦЕЙ БЫЛ',
            value: `${killerCitizen.job} · ${GROUP_LABELS[killerCitizen.group]}`,
            strong: true,
            tone: 'bad' as const
          }
        ]
      : []),
    ...(trueMotive
      ? [
          {
            label: verdict.length > 0 ? 'НАСТОЯЩИЙ МОТИВ' : 'МОТИВ',
            value: `${trueMotive.title} — ${trueMotive.description}`,
            tone: 'ink' as const
          }
        ]
      : []),
    ...(reveal
      ? [{ label: 'ЕМУ ПОДЫГРЫВАЛИ', value: GROUP_LABELS[reveal.allyGroup], tone: 'ink' as const }]
      : []),
    {
      label: 'ЖЕРТВ',
      value: lastVictim
        ? `${view.killsCount} из 5 · последняя на ходу ${lastVictim.turnNumber}`
        : `${view.killsCount} из 5`,
      tone: 'ink'
    },
    {
      label: 'ВОПРОСОВ ЗАДАНО',
      value:
        questions === 0
          ? 'ни одного'
          : `${questions} · из них ${tokenAnswers} по жетонам полиции`,
      tone: 'ink'
    },
    {
      label: 'ХОДОВ СЫГРАНО',
      value: String(view.turnNumber),
      tone: 'ink'
    },
    {
      label: 'ИСХОД',
      value: view.winner === 'detective' ? 'Победа детектива' : 'Победа убийцы',
      strong: true,
      tone: view.winner === room.session.role ? 'good' : 'bad'
    }
  ];

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      {room.view.role === 'detective' ? (
        <DetectiveScreen
          view={room.view}
          {...common}
          opponentName={opponentInfo?.username ?? 'Убийца'}
        />
      ) : (
        <KillerScreen
          view={room.view}
          {...common}
          opponentName={opponentInfo?.username ?? 'Детектив'}
        />
      )}
      <FinalDialog
        open={room.view.phase === 'finished'}
        verdict={verdict}
        solved={room.view.winner === 'detective'}
        reason={room.view.winReason}
        roomCode={room.session.roomCode}
        turnNumber={room.view.turnNumber}
        rows={finalRows}
        killer={killerCitizen}
        onMenu={toMenu}
      />
      <MorningPaper view={room.view} />
      <PhaseCut gameId={room.view.id} phase={room.view.phase} turnNumber={room.view.turnNumber} />
      {!room.online && <ConnectionVeil mode="lost" delayMs={900} />}
    </div>
  );
}
