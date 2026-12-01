// worker-app/components/SignedImage.jsx
import React, { useEffect, useState } from 'react';
import { View, Image, ActivityIndicator } from 'react-native';
import uploadService from '@/services/uploadService';

export default function SignedImage({ path, style, fallbackIcon = null, resizeMode = 'cover' }) {
    const [uri, setUri] = useState(null);
    const [loading, setLoading] = useState(true);
    const imagePath = path?.includes('https://')
        ? path.split('/').slice(-2).join('/')
        : path;
    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            if (!path) { setLoading(false); return; }
            setLoading(true);

            const signed = await uploadService.getReadSignedUrl(imagePath);
            setUri(signed);
            setLoading(false);
        };

        load();
        return () => { cancelled = true; };
    }, [path]);

    if (loading) {
        return (
            <View style={[style, { alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3F4F6' }]}>
                <ActivityIndicator size="small" color="#FF6B35" />
            </View>
        );
    }

      if (!uri) {
        return (
          <View style={[style, { alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3F4F6' }]}>
            {fallbackIcon}
          </View>
        );
      }
console.log("uri:",uri)
    return <Image source={{ uri }} style={style} resizeMode={resizeMode} />;
}