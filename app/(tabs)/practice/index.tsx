import { alertListItemButton } from "@/components/Clases";
import {
  deleteTrainerSession,
  getTrainerSessions,
} from "@/components/db/trainerDB";
import CustomButton from "@/components/shared/utils/CustomButton";
import { CustomListItem } from "@/components/shared/utils/CustomListItem";
import CustomSearchBar from "@/components/shared/utils/CustomSearchBar";
import { TrainerSessionSummary } from "@/components/trainer/trainerTypes";
import { globalStyles } from "@/styles/Styles";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";

type SessionListItem = {
  id: number;
  value: string;
  session: TrainerSessionSummary;
};

function toSessionListItem(session: TrainerSessionSummary): SessionListItem {
  const langTag = session.targetLang.toUpperCase();
  const scoreTag =
    session.lastScore != null && session.lastTotal && session.lastTotal > 0
      ? ` (${Math.round((100 * session.lastScore) / session.lastTotal)}%)`
      : "";
  return {
    id: session.id,
    value: `[${langTag}] ${session.topic}${scoreTag}`,
    session,
  };
}

export default function PracticeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [sessions, setSessions] = useState<SessionListItem[]>([]);
  const [filteredSessions, setFilteredSessions] = useState<SessionListItem[]>(
    [],
  );

  const loadSessions = useCallback(() => {
    const all = getTrainerSessions().map(toSessionListItem);
    setSessions(all);
    setFilteredSessions(all);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSessions();
    }, [loadSessions]),
  );

  const onDeleteAlert: alertListItemButton = {
    title: t("practice.askDeleteSession"),
  };

  const handleOpen = (item: SessionListItem) => {
    router.push(`/practice/${item.id}` as never);
  };

  const handleDelete = (item: SessionListItem) => {
    deleteTrainerSession(item.id);
    loadSessions();
  };

  return (
    <View style={globalStyles.container}>
      <CustomSearchBar
        items={sessions}
        searchKeys={["value"]}
        onResults={setFilteredSessions}
        placeholder={t("general.searchPlaceholder")}
      />
      <ScrollView>
        <CustomListItem
          items={filteredSessions}
          onOpen={handleOpen}
          onDelete={handleDelete}
          alertOnDelete={onDeleteAlert}
          emptyMessage={t("practice.emptySessions")}
        />
      </ScrollView>
      <CustomButton
        text={t("practice.stats.button")}
        onPress={() => router.push("/practice/stats" as never)}
        secondary
      />
      <CustomButton
        text={t("practice.newSession.new")}
        onPress={() => router.push("/practice/newSession" as never)}
      />
    </View>
  );
}
