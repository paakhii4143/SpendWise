import Lucide from "@react-native-vector-icons/lucide";

type Props = { name: string; size?: number; color: string };

export function Icon({ name, size = 20, color }: Props) {
  return <Lucide name={name as any} size={size} color={color} />;
}
