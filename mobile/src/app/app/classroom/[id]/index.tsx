import { useLocalSearchParams } from "expo-router";
import { ClassView } from "~/features/classroom/class-view";

export default function ClassScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ClassView id={id} />;
}
