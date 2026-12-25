import { Redirect, useLocalSearchParams } from "expo-router";
import { AuthForm } from "@/components/auth-form";
import { useGlossary } from "@/hooks/use-glossary";

export default function SharedEntry() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profileId } = useGlossary();

  // Keep the incoming URL mounted until sign-in completes.
  if (!profileId) return <AuthForm />;
  if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id)) {
    return <Redirect href="/" />;
  }
  return <Redirect href={{ pathname: "/", params: { entryId: id } }} />;
}
