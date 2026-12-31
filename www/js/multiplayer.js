/* Kite Warzone - Supabase Realtime Friend Room Multiplayer */
(function () {
  class MultiplayerManager {
    constructor() {
      this.roomCode = null;
      this.role = null;
      this.userId = null;
      this.client = null;
      this.channel = null;
      this.timer = null;
      this.busy = false;
      this.lastWrite = 0;
      this.setupListeners();
    }

    async connect() {
      if (this.client && this.userId) return;

      if (!window.supabase || !window.supabase.createClient) {
        throw new Error('Supabase SDK load nahi hua. Internet connection check karo.');
      }

      const SUPABASE_URL = 'https://ejwjsvqnrdxxdgyjlkkk.supabase.co';
      const SUPABASE_KEY = 'sb_publishable_Jg02JwguhiGjdPZNGMeqDQ_ECo328R1';

      this.client = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
      );

      let { data: { session } = {}, error } =
        await this.client.auth.getSession();

      if (error) throw error;

      if (!session) {
        const result = await this.client.auth.signInAnonymously();
        if (result.error) throw result.error;
        session = result.data.session;
      }

      if (!session || !session.user) {
        throw new Error('Anonymous login nahi hua. Supabase Auth settings check karo.');
      }

      this.userId = session.user.id;
    }

    setupListeners() {
      const open = document.getElementById('btn-open-multi');
      const close = document.getElementById('btn-close-multi');
      const host = document.getElementById('btn-host-room');
      const join = document.getElementById('btn-join-room');
      const copy = document.getElementById('btn-copy-code');

      if (open) open.onclick = () => window.GameActions.openMultiplayer();
      if (close) close.onclick = () => window.GameActions.closeMultiplayer();
      if (host) host.onclick = () => this.createRoom();
      if (join) join.onclick = () => this.joinRoom();
      if (copy) copy.onclick = () => this.copyCode();
    }

    showStatus(message, error = false) {
      const el = document.getElementById('multi-status');

      if (el) {
        el.textContent = message;
        el.style.color = error ? '#ff7070' : '#7CFFB2';
      }
    }

    makeRoomCode() {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let code = 'WAR-';

      for (let i = 0; i < 4; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
      }

      return code;
    }

    async createRoom() {
      try {
        this.showStatus('Supabase se connect ho raha hai...');
        await this.connect();

        let room = null;

        for (let attempt = 0; attempt < 5 && !room; attempt++) {
          const roomCode = this.makeRoomCode();

          const { data, error } = await this.client
            .from('multiplayer_rooms')
            .insert({
              room_code: roomCode,
              host_id: this.userId,
              status: 'waiting'
            })
            .select()
            .single();

          if (!error) {
            room = data;
          } else if (error.code !== '23505') {
            throw error;
          }
        }

        if (!room) {
          throw new Error('Room code generate nahi hua. Dobara try karo.');
        }

        this.roomCode = room.room_code;
        this.role = 'host';

        await this.saveOwnState(
          this.getState() || this.defaultState()
        );

        document.getElementById('room-code-display').textContent =
          this.roomCode;

        this.showStatus(
          'Room ready! Friend ko code bhejo. Friend join karega toh battle shuru hogi.'
        );

        this.startGame();
        this.subscribeRoom();
        this.startSync();

      } catch (error) {
        this.showStatus(this.errorMessage(error), true);
      }
    }

    async joinRoom() {
      const input = document.getElementById('input-join-code');
      const code = (input ? input.value : '').trim().toUpperCase();

      if (!code) {
        return this.showStatus('Pehle friend ka room code daalo.', true);
      }

      try {
        this.showStatus('Supabase se connect ho raha hai...');
        await this.connect();

        const { data: found, error: findError } = await this.client
          .from('multiplayer_rooms')
          .select('room_code,host_id,guest_id,status')
          .eq('room_code', code)
          .eq('status', 'waiting')
          .maybeSingle();

        if (findError) throw findError;

        if (!found) {
          throw new Error('Room nahi mila ya room pehle se full hai.');
        }

        const { data: joined, error: joinError } = await this.client
          .from('multiplayer_rooms')
          .update({
            guest_id: this.userId,
            status: 'playing',
            updated_at: new Date().toISOString()
          })
          .eq('room_code', code)
          .eq('status', 'waiting')
          .is('guest_id', null)
          .select()
          .maybeSingle();

        if (joinError) throw joinError;

        if (!joined) {
          throw new Error('Room kisi aur ne join kar liya. Naya code lo.');
        }

        this.roomCode = joined.room_code;
        this.role = 'guest';

        await this.saveOwnState(
          this.getState() || this.defaultState()
        );

        this.showStatus('Room join ho gaya! Battle shuru.');

        this.startGame();
        this.subscribeRoom();
        this.startSync();

      } catch (error) {
        this.showStatus(this.errorMessage(error), true);
      }
    }

    errorMessage(error) {
      const message = error && error.message
        ? error.message
        : 'Unknown error';

      if (/anonymous|sign.?in|auth/i.test(message)) {
        return message +
          ' — Supabase Authentication mein Anonymous Sign-Ins enable karo.';
      }

      if (/row-level security|permission denied|policy/i.test(message)) {
        return message +
          ' — multiplayer tables ki RLS policies abhi set nahi hain.';
      }

      return message;
    }

    defaultState() {
      return {
        x: 0.5,
        y: 0.5,
        angle: 0,
        stringLength: 120,
        tension: 0.5,
        cut: false
      };
    }

    startGame() {
      document.getElementById('screen-multi').classList.remove('active');
      document.getElementById('screen-start').classList.remove('active');
      document.getElementById('hud-container').style.display = 'block';

      window.GameActions.initEngine();
      window.GameActions.startMultiplayerGame();
    }

    getState() {
      const game = window.GameActions.getEngine();

      if (!game || !game.player) return null;

      const k = game.player;

      return {
        x: k.x / game.W,
        y: k.y / game.H,
        angle: k.angle,
        stringLength: k.stringLength,
        tension: k.tension,
        cut: !!k.cut
      };
    }

    async saveOwnState(state) {
      const row = {
        room_code: this.roomCode,
        player_id: this.userId,
        role: this.role,
        x: state.x,
        y: state.y,
        angle: state.angle,
        string_length: state.stringLength,
        tension: state.tension,
        is_cut: !!state.cut,
        updated_at: new Date().toISOString()
      };

      const { error } = await this.client
        .from('multiplayer_players')
        .upsert(row, {
          onConflict: 'room_code,player_id'
        });

      if (error) throw error;
    }

    subscribeRoom() {
      if (this.channel) {
        this.client.removeChannel(this.channel);
      }

      this.channel = this.client
        .channel('kw-room-' + this.roomCode)

        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'multiplayer_players',
          filter: 'room_code=eq.' + this.roomCode
        }, (payload) => {

          if (
            payload.new &&
            payload.new.player_id !== this.userId
          ) {
            this.applyOpponent(payload.new);
          }

          if (
            payload.eventType === 'DELETE' &&
            payload.old &&
            payload.old.player_id !== this.userId
          ) {
            this.setOpponentStatus(false);
          }
        })

        .on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'multiplayer_rooms',
          filter: 'room_code=eq.' + this.roomCode
        }, (payload) => {

          if (payload.new && payload.new.guest_id) {
            this.setOpponentStatus(true);
          }
        })

        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            this.loadOpponent();
          }

          if (status === 'CHANNEL_ERROR') {
            this.showStatus(
              'Realtime connection error. Internet check karo.',
              true
            );
          }
        });
    }

    async loadOpponent() {
      if (!this.roomCode) return;

      const { data, error } = await this.client
        .from('multiplayer_players')
        .select('*')
        .eq('room_code', this.roomCode)
        .neq('player_id', this.userId)
        .maybeSingle();

      if (!error && data) {
        this.applyOpponent(data);
      }
    }

    applyOpponent(row) {
      const game = window.GameActions.getEngine();

      if (!game) return;

      game.isMultiplayer = true;

      game.remoteOpponent = {
        x: Number(row.x),
        y: Number(row.y),
        angle: Number(row.angle),
        stringLength: Number(row.string_length),
        tension: Number(row.tension),
        cut: !!row.is_cut
      };

      this.setOpponentStatus(true);
    }

    setOpponentStatus(connected) {
      const badge = document.getElementById('opponent-status-badge');

      if (badge) {
        badge.textContent = connected
          ? '🌐 FRIEND CONNECTED'
          : '⌛ WAITING FOR FRIEND';
      }
    }

    startSync() {
      if (this.timer) clearInterval(this.timer);

      this.timer = setInterval(() => this.sync(), 250);
      this.sync();
    }

    async sync() {
      if (!this.roomCode || !this.client || this.busy) return;

      const state = this.getState();
      if (!state) return;

      const now = Date.now();

      if (now - this.lastWrite < 220) return;

      this.lastWrite = now;
      this.busy = true;

      try {
        await this.saveOwnState(state);

        const { data: room, error } = await this.client
          .from('multiplayer_rooms')
          .select('guest_id,status')
          .eq('room_code', this.roomCode)
          .maybeSingle();

        if (error) throw error;

        this.setOpponentStatus(
          !!(
            room &&
            (
              this.role === 'host'
                ? room.guest_id
                : room.status === 'playing'
            )
          )
        );

      } catch (error) {
        this.showStatus(
          'Connection issue: ' + this.errorMessage(error),
          true
        );
      } finally {
        this.busy = false;
      }
    }

    async copyCode() {
      if (!this.roomCode) {
        return this.showStatus('Pehle room create karo.', true);
      }

      try {
        await navigator.clipboard.writeText(this.roomCode);
        this.showStatus('Room code copied: ' + this.roomCode);
      } catch (_) {
        this.showStatus('Room code: ' + this.roomCode);
      }
    }

    async leave() {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;

      if (this.channel && this.client) {
        await this.client.removeChannel(this.channel);
        this.channel = null;
      }

      if (this.roomCode && this.client && this.userId) {
        try {
          await this.client
            .from('multiplayer_players')
            .delete()
            .eq('room_code', this.roomCode)
            .eq('player_id', this.userId);

          if (this.role === 'host') {
            await this.client
              .from('multiplayer_rooms')
              .delete()
              .eq('room_code', this.roomCode);

          } else {
            await this.client
              .from('multiplayer_rooms')
              .update({
                guest_id: null,
                status: 'waiting',
                updated_at: new Date().toISOString()
              })
              .eq('room_code', this.roomCode);
          }

        } catch (_) {}
      }

      this.roomCode = null;
      this.role = null;

      const game = window.GameActions.getEngine();

      if (game) {
        game.isMultiplayer = false;
        game.remoteOpponent = null;
        game.enemy = game.createKite(false);
      }
    }
  }

  window.multiplayerManager = new MultiplayerManager();
})();
