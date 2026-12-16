import { FIRE_WOOD_COST } from '../game/data';
import * as E from '../game/engine';
import { useGame } from '../game/store';
import { UiIcon } from './UiIcon';

interface CardSpec {
  title: string;
  body: string;
  action?: { label: string; run: () => void };
}

export function TutorialCard({ inline = false }: { inline?: boolean }) {
  const s = useGame((st) => st);
  const { tutorial, ui, resources, quests, roster, gameTime } = s;
  if (tutorial.done || tutorial.step === 'done') return null;
  if (ui.modal) return null;
  if (!inline) {
    if (ui.view !== 'base') return null;
    if (ui.selectedBuilding) return null;
  }

  const step = tutorial.step;
  const wood = resources.wood;
  const tentAction: CardSpec['action'] =
    ui.view === 'base'
      ? { label: 'Show me the tent', run: () => s.selectBuilding('tent') }
      : { label: 'Go to camp', run: () => s.setView('base') };
  const openConstruct: CardSpec['action'] | undefined =
    ui.view === 'construct' ? undefined : { label: 'Open Construct', run: () => s.setView('construct') };
  const openTasks: CardSpec['action'] | undefined =
    ui.view !== 'tasks' ? { label: 'Open Tasks', run: () => s.setView('tasks') } : undefined;

  let spec: CardSpec | null = null;

  if (step === 'wake') {
    spec = {
      title: 'You wake.',
      body: 'A tent. No fire. No memory of how you got here. The woods press close — you will need wood, food, and fire before dark.',
      action: { label: 'Look for food', run: () => s.setView('tasks') },
    };
  } else if (step === 'send') {
    const who = roster[0]?.name ?? 'Your hand';
    spec = {
      title: 'Send your first quest',
      body: `${who} can search the Surrounding Woods. On the Tasks board, pick a hand, then set the timer to more than 5 minutes — shorter trips bring back wood only, never food.`,
      action: openTasks,
    };
  } else if (step === 'wait') {
    const next = [...quests].sort((a, b) => a.completesAt - b.completesAt)[0];
    spec = {
      title: 'Wait for the woods to give',
      body: `They are out under the trees.${
        next ? ` Next back in ${E.fmtRemaining(next.completesAt - gameTime)}.` : ''
      } The world keeps its own time — tend the camp while you wait, or finish the trip early from the Tasks board.`,
      action: openTasks,
    };
  } else if (step === 'need_food') {
    spec = {
      title: 'No food came back',
      body: 'Trips of 5 minutes or less only yield wood. Send another quest — this time set the timer to more than 5 minutes. Longer trips haul more wood, too.',
      action: openTasks,
    };
  } else if (step === 'fire') {
    if (wood >= FIRE_WOOD_COST) {
      spec = {
        title: 'Light the fire',
        body: `You have ${wood} wood. Tap the tent and light a small fire inside — ${FIRE_WOOD_COST} wood buys warmth, light, and a flame to cook over.`,
        action: tentAction,
      };
    } else {
      spec = {
        title: 'The fire is still cold',
        body: `Lighting the fire costs ${FIRE_WOOD_COST} wood and you have ${wood}. Send another quest to bring more back.`,
        action: openTasks,
      };
    }
  } else if (step === 'construct') {
    const cost = E.cookingStationCost(s).cost;
    if (wood >= cost) {
      spec = {
        title: 'Build a Cooking Station',
        body: `The fire is lit, but the tent has no pot. Open Construct and build a Cooking Station — ${cost} wood. It unlocks cooking and the Cook duty.`,
        action: openConstruct,
      };
    } else {
      spec = {
        title: 'Wood for a Cooking Station',
        body: `A Cooking Station costs ${cost} wood and you have ${wood}. Send another quest for more wood — longer trips haul far more.`,
        action: openTasks,
      };
    }
  } else if (step === 'cook') {
    spec = {
      title: 'Cook the squirrel',
      body: 'Raw squirrel is not food yet. Tap the Cooking Station beside the tent and cook the meat over its hanging pot.',
      action:
        ui.view === 'base'
          ? { label: 'Show me the station', run: () => s.selectBuilding('cookingStation') }
          : { label: 'Go to camp', run: () => s.setView('base') },
    };
  } else if (step === 'upgrade') {
    const cost = E.cabinCost(s).cost;
    if (wood >= cost) {
      spec = {
        title: 'Raise a cabin',
        body: `The tent will not last. Open Construct and raise the one-room cabin — ${cost} wood. A cabin sleeps six, unlocks the Bookshelf and doubles every duty slot.`,
        action: openConstruct,
      };
    } else {
      spec = {
        title: 'More wood for the cabin',
        body: `A one-room cabin needs ${cost} wood and you have ${wood}. Send another quest — longer trips haul far more.`,
        action: openTasks,
      };
    }
  } else if (step === 'arrival') {
    spec = {
      title: 'Someone at the treeline',
      body: 'Smoke carries far. A stranger is walking toward the camp — open Characters and decide whether to welcome them.',
      action: { label: 'Open Characters', run: () => s.setView('characters') },
    };
  }

  if (!spec) return null;

  return (
    <aside className={`tutorial-card ${inline ? 'inline' : 'floating'}`} role="note">
      <div className="tutorial-mark">
        <UiIcon name="fire" size={18} />
      </div>
      <div className="tutorial-main">
        <div className="tutorial-kicker">the first night</div>
        <h3 className="tutorial-title">{spec.title}</h3>
        <p className="tutorial-body">{spec.body}</p>
        {spec.action && (
          <div className="tutorial-actions">
            <button className="btn primary small" onClick={spec.action.run}>
              {spec.action.label}
            </button>
          </div>
        )}
      </div>
      <button className="tutorial-skip" onClick={() => s.skipTutorial()} title="Skip the guide">
        skip
      </button>
    </aside>
  );
}
