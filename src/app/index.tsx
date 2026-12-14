import { FlatList } from 'react-native';
import { SafeArea, ThemedText } from '../../shared_react_native/src/componen';

export default function Index() {
  return (
    <SafeArea edgesBottom={false} edgesTop={false}>
      <ThemedText>Oke</ThemedText>
      <FlatList data={undefined}      />
    </SafeArea>
  );
}
