import { Ionicons } from '@expo/vector-icons';

type IkonAdi = React.ComponentProps<typeof Ionicons>['name'];

export const tabIcon =
  (name: IkonAdi) =>
  ({ color, size }: { color: unknown; size: number }) => <Ionicons name={name} color={color as string} size={size} />;
