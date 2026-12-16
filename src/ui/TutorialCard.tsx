import { FIRE_WOOD_COST } from '../game/data';
import * as E from '../game/engine';
import { useGame } from '../game/store';
import { PixelIcon } from './PixelIcon';

interface CardSpec {
  title: string;
  body: string;
  action?: { label: string; run: () => void };
  secondary?: { label: string; run: () => void };
}

export function TutorialCard({ inline = false }: { inline?: boolean }) {
  const s = useGame((st) => st);
  const { tutorial, ui, resources, quests, roster, gameTime, settings } = s;
  if (tutorial.done || tutorial.step === 'done') return null;
  if (ui.modal) return null;
  if (!inline) {
    if (ui.view !== 'base') return null;
    if (ui.selectedBuilding) return null;
  }

  const step = tutorial.step;
  const wood = resources.wood;
  let spec: CardSpec | null = null;

  if (step === 'wake') {
    spec = {
      title: 'You wake.',
      body: 'A tent. A cold fire pit. No memory of how you got here. The woods press close — you will need wood, food, and fire before dark.',
      action: { label: 'Look for food', run: () => s.setView('tasks') },
    };
  } else if (step === 'send') {
    const who = roster[0]?.name ?? 'Your hand';
    spec = {
      title: 'Send your first quest',
      body: `${who} can search the Surrounding Woods. On the Tasks board, pick a hand, then set the timer to more than 5 minutes — shorter trips bring back wood only, never food.`,
      action:
        ui.view !== 'tasks' ? { label: 'Open Tasks', run: () => s.setView('tasks') } : undefined,
    };
  } else if (step === 'wait') {
    const next = [...quests].sort((a, b) => a.completesAt - b.completesAt)[0];
    spec = {
      title: 'Wait for the woods to give',
      body: `They are out under the trees.${
        next ? ` Next back in ${E.fmtRemaining(next.completesAt - gameTime)}.` : ''
      } Time crawls out here — hasten it with the hourglass if you are impatient.`,
      action:
        settings.speed < 60
          ? { label: 'Hasten time ×60', run: () => s.setSpeed(60) }
          : undefined,
    };
  } else if (step === 'need_food') {
    spec = {
      title: 'No food came back',
      body: 'Trips of 5 minutes or less only yield wood. Send another quest — this time set the timer to more than 5 minutes. Longer trips haul more wood, too.',
      action: ui.view !== 'tasks' ? { label: 'Open Tasks', run: () => s.setView('tasks') } : undefined,
      secondary:
        settings.speed < 60
          ? { label: 'Time ×60', run: () => s.setSpeed(60) }
          : undefined,
    };
  } else if (step === 'fire') {
    if (wood >= FIRE_WOOD_COST) {
      spec = {
        title: 'Light the campfire',
        body: `You have ${wood} wood. Tap the cold campfire in the clearing and light it — ${FIRE_WOOD_COST} wood buys warmth, light, and a way to cook.`,
        action:
          ui.view === 'base'
            ? { label: 'Show me the fire', run: () => s.selectBuilding('campfire') }
            : { label: 'Go to camp', run: () => s.setView('base') },
      };
    } else {
      spec = {
        title: 'The fire is still cold',
        body: `Lighting the campfire costs ${FIRE_WOOD_COST} wood and you have ${wood}. Send another quest to bring more back.`,
        action: ui.view !== 'tasks' ? { label: 'Open Tasks', run: () => s.setView('tasks') } : undefined,
        secondary:
          settings.speed < 60
            ? { label: 'Time ×60', run: () => s.setSpeed(60) }
            : undefined,
      };
    }
  } else if (step === 'cook') {
    spec = {
      title: 'Cook the squirrel',
      body: 'Raw squirrel is not food yet. Tap the lit campfire and cook the meat over the flames.',
      action:
        ui.view === 'base'
          ? { label: 'Show me the fire', run: () => s.selectBuilding('campfire') }
          : { label: 'Go to camp', run: () => s.setView('base') },
    };
  } else if (step === 'upgrade') {
    const cost = E.cabinCost(s).cost;
    if (wood >= cost) {
      spec = {
        title: 'Raise a cabin',
        body: `The tent will not last. Tap the tent and raise a one-room cabin — ${cost} wood. A cabin shelters one idle hand, who then recovers stamina quickly by the fire.`,
        action:
          ui.view === 'base'
            ? { label: 'Show me the tent', run: () => s.selectBuilding('tent') }
            : { label: 'Go to camp', run: () => s.setView('base') },
      };
    } else {
      spec = {
        title: 'More wood for the cabin',
        body: `A one-room cabin needs ${cost} wood and you have ${wood}. Send another quest — longer trips haul far more. A hand on Build duty also shaves wood off the cost.`,
        action: ui.view !== 'tasks' ? { label: 'Open Tasks', run: () => s.setView('tasks') } : undefined,
        secondary:
          settings.speed < 60
            ? { label: 'Time ×60', run: () => s.setSpeed(60) }
            : undefined,
      };
    }
  } else if (step === 'arrival') {
    spec = {
      title: 'Someone at the treeline',
      body: 'Smoke carries far. A stranger is walking toward the firelight — open Characters and decide whether to welcome them to the camp.',
      action: { label: 'Open Characters', run: () => s.setView('characters') },
    };
  }

  if (!spec) return null;

  return (
    <aside className={`tutorial-card ${inline ? 'inline' : 'floating'}`} role="note">
      <div className="tutorial-mark">
        <PixelIcon name="fire" size={20} />
      </div>
      <div className="tutorial-main">
        <div className="tutorial-kicker">the first night</div>
        <h3 className="tutorial-title">{spec.title}</h3>
        <p className="tutorial-body">{spec.body}</p>
        {(spec.action || spec.secondary) && (
          <div className="tutorial-actions">
            {spec.action && (
              <button className="btn primary small" onClick={spec.action.run}>
                {spec.action.label}
              </button>
            )}
            {spec.secondary && (
              <button className="btn ghost small" onClick={spec.secondary.run}>
                {spec.secondary.label}
              </button>
            )}
          </div>
        )}
      </div>
      <button className="tutorial-skip" onClick={() => s.skipTutorial()} title="Skip the guide">
        skip
      </button>
    </aside>
  );
}
