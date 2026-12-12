import { useQuery } from '@tanstack/react-query';
import { Button, StyleSheet, Text, View } from 'react-native';
import { getBackendHealth } from '../api/health';

export default function HomeScreen() {
  const health = useQuery({ queryKey: ['backend-health'], queryFn: getBackendHealth, enabled: false });
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Personal Finance</Text>
      <Text>Project foundation is ready.</Text>
      <Button title="Check backend" onPress={() => { void health.refetch(); }} disabled={health.isFetching} />
      <Text accessibilityLiveRegion="polite">
        {health.isFetching ? 'Checking…' : health.isError ? 'Backend unavailable. Check API URL and network.' : health.data ? `Backend: ${health.data.status}` : 'Backend not checked'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16 },
  title: { fontSize: 24, fontWeight: '600' },
});
