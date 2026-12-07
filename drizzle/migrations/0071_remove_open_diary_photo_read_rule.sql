-- Dagboksbilder läses bara via serverns tillfälliga länkar efter projektkontroll; inloggade konton ska inte kunna läsa bildlagringen direkt.
DROP POLICY IF EXISTS diary_photo_read ON storage.objects;