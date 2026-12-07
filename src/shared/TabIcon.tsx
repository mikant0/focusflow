import { StyleSheet, View } from 'react-native';

export type TabIconName = 'timer' | 'tasks' | 'habits' | 'stats' | 'auth';

type Props = {
  name: TabIconName;
  color: string;
};

function TimerIcon({ color }: { color: string }) {
  return (
    <View style={styles.box}>
      <View style={[styles.timerTop, { backgroundColor: color }]} />
      <View style={[styles.timerRing, { borderColor: color }]}>
        <View style={[styles.timerHand, { backgroundColor: color }]} />
      </View>
    </View>
  );
}

function TasksIcon({ color }: { color: string }) {
  return (
    <View style={styles.tasksBox}>
      <View style={styles.taskLineRow}>
        <View style={[styles.taskDot, { backgroundColor: color }]} />
        <View style={[styles.taskBarLong, { backgroundColor: color }]} />
      </View>
      <View style={styles.taskLineRow}>
        <View style={[styles.taskDot, { backgroundColor: color }]} />
        <View style={[styles.taskBarShort, { backgroundColor: color }]} />
      </View>
      <View style={styles.taskLineRow}>
        <View style={[styles.taskDot, { backgroundColor: color }]} />
        <View style={[styles.taskBarLong, { backgroundColor: color }]} />
      </View>
    </View>
  );
}

function HabitsIcon({ color }: { color: string }) {
  return (
    <View style={styles.box}>
      <View style={[styles.habitOuter, { borderColor: color }]}>
        <View style={[styles.habitInner, { backgroundColor: color }]} />
      </View>
    </View>
  );
}

function StatsIcon({ color }: { color: string }) {
  return (
    <View style={styles.statsBox}>
      <View style={[styles.statBar, { height: 6, backgroundColor: color }]} />
      <View style={[styles.statBar, { height: 13, backgroundColor: color }]} />
      <View style={[styles.statBar, { height: 9, backgroundColor: color }]} />
    </View>
  );
}

function AuthIcon({ color }: { color: string }) {
  return (
    <View style={styles.authBox}>
      <View style={[styles.authHead, { borderColor: color }]} />
      <View style={[styles.authBody, { borderColor: color }]} />
    </View>
  );
}

const ICONS: Record<TabIconName, (props: { color: string }) => React.JSX.Element> = {
  timer: TimerIcon,
  tasks: TasksIcon,
  habits: HabitsIcon,
  stats: StatsIcon,
  auth: AuthIcon,
};

/** Sekme çubuğu için hafif, saf React Native vektörel ikonlar. */
export function TabIcon({ name, color }: Props) {
  const Icon = ICONS[name];
  return <Icon color={color} />;
}

const styles = StyleSheet.create({
  box: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerTop: {
    width: 6,
    height: 2,
    borderRadius: 1,
    marginBottom: 1,
  },
  timerRing: {
    width: 15,
    height: 15,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 2,
  },
  timerHand: {
    width: 2,
    height: 5,
    borderRadius: 1,
  },
  tasksBox: {
    width: 18,
    height: 18,
    justifyContent: 'space-evenly',
  },
  taskLineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  taskDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
  },
  taskBarLong: {
    height: 2,
    flex: 1,
    borderRadius: 1,
  },
  taskBarShort: {
    height: 2,
    width: 9,
    borderRadius: 1,
  },
  habitOuter: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statsBox: {
    width: 18,
    height: 16,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 1,
  },
  statBar: {
    width: 3.5,
    borderRadius: 2,
  },
  authBox: {
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1.5,
  },
  authHead: {
    width: 7,
    height: 7,
    borderRadius: 4,
    borderWidth: 2,
  },
  authBody: {
    width: 13,
    height: 7,
    borderTopLeftRadius: 7,
    borderTopRightRadius: 7,
    borderWidth: 2,
    borderBottomWidth: 0,
  },
});
