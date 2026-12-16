import { StyleSheet, View } from 'react-native';
import { CameraScreen } from '../camera/CameraScreen';
import { HomeScreen } from '../home/HomeScreen';
import { MyScreen } from '../my/MyScreen';
import { colors } from '../ui/theme';
import { AppDataProvider, useAppData } from './AppData';
import { TabBar } from './TabBar';

/** 앱(iOS·Android) 본 화면: 홈 · 카메라 · 마이 탭. 보이는 탭만 그려서 다른 탭에 있을 때는 카메라가 꺼진다 */
export function MainScreen() {
  return (
    <AppDataProvider>
      <Tabs />
    </AppDataProvider>
  );
}

function Tabs() {
  const { tab, setTab } = useAppData();
  return (
    <View style={styles.root}>
      <View style={styles.body}>
        {tab === 'home' ? <HomeScreen /> : tab === 'camera' ? <CameraScreen /> : <MyScreen />}
      </View>
      <TabBar tab={tab} onTab={setTab} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1 },
});
