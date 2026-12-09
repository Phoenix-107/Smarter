import { useState } from 'react';
import { Image, Text, View } from 'react-native';
import { Button, Card, Rating } from '@/components';
import type { Recommendation } from '@/types/wellness';
import { activityImage } from '@/utils/images';
import { colors, radius } from '@/utils/theme';

type Action = 'accept' | 'complete' | 'postpone' | 'dismiss';

interface Props {
  rec: Recommendation;
  busy: boolean;
  onAct: (action: Action, effort?: number) => void;
}

const STATUS_LABEL: Record<Recommendation['status'], string> = {
  pending: 'Suggested', accepted: 'Accepted', completed: 'Completed', postponed: 'Postponed', dismissed: 'Skipped',
};

export function RecommendationCard({ rec, busy, onAct }: Props) {
  const [showSteps, setShowSteps] = useState(false);
  const [rating, setRating] = useState<number | null>(null);
  const open = rec.status === 'pending' || rec.status === 'accepted' || rec.status === 'postponed';

  return (
    <Card>
      <Image source={activityImage(rec.category, rec.environment)} style={{ height: 120, borderRadius: radius.md }} accessibilityIgnoresInvertColors />
      <View style={{ gap: 2 }}>
        <Text style={{ fontSize: 17, fontWeight: '700', color: colors.text }}>{rec.activityTitle}</Text>
        <Text style={{ fontSize: 13, color: colors.muted }}>
          {rec.scheduledWindow} · {rec.durationMinutes} min · {rec.intensity} · {STATUS_LABEL[rec.status]}
        </Text>
      </View>
      <Text style={{ fontSize: 14, color: colors.text, lineHeight: 20 }}>{rec.reason}</Text>
      {rec.adaptationNote ? <Text style={{ fontSize: 13, color: colors.muted }}>{rec.adaptationNote}</Text> : null}

      <Button title={showSteps ? 'Hide steps' : 'Show steps'} variant="ghost" small onPress={() => setShowSteps(!showSteps)} />
      {showSteps ? (
        <View style={{ gap: 6 }}>
          {rec.instructions.map((s, i) => (
            <Text key={i} style={{ fontSize: 14, color: colors.text }}>{i + 1}. {s}</Text>
          ))}
        </View>
      ) : null}

      {open ? (
        rating !== null ? (
          <View style={{ gap: 8 }}>
            <Rating label="How hard did it feel?" value={rating} onChange={setRating} lowLabel="Easy" highLabel="Very hard" />
            <Button title="Save as completed" onPress={() => onAct('complete', rating || undefined)} loading={busy} />
          </View>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {rec.status === 'pending' ? <Button title="Start" small onPress={() => onAct('accept')} disabled={busy} /> : null}
            <Button title="Done" small variant="secondary" onPress={() => setRating(3)} disabled={busy} />
            <Button title="Later" small variant="ghost" onPress={() => onAct('postpone')} disabled={busy} />
            <Button title="Skip" small variant="ghost" onPress={() => onAct('dismiss')} disabled={busy} />
          </View>
        )
      ) : null}
    </Card>
  );
}
