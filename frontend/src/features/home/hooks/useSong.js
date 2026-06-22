    import { getSong } from "../service/song.api";
    import { useContext } from "react";
    import { SongContext } from "../song.context";


    export const useSong = () => {
        const context = useContext(SongContext)

        const { loading, setLoading, song, setSong } = context

       async function handleGetSong({ mood }) {
    setLoading(true);
    const response = await getSong({ mood });
    
    // Check karo ki response mein array hai ya single object
    const songList = response.song; 

    if (songList && songList.length > 0) {
        // Random gaana select karo list mein se
        const randomIndex = Math.floor(Math.random() * songList.length);
        setSong(songList[randomIndex]);
    }
    setLoading(false);
}
        return { loading, song, handleGetSong }

    }