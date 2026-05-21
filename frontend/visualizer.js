// ============================================
// ADAM STUDIO: Neon Beats - Three.js Visualizer
// ============================================

class NeonBeatsVisualizer {
  constructor() {
    this.canvas = document.getElementById("visualizerCanvas");
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.audioContext = null;
    this.analyser = null;
    this.dataArray = null;
    this.bufferLength = 0;
    this.audioSource = null;
    this.audioElement = null;
    this.isPlaying = false;
    this.animationId = null;

    // Visualization options
    this.currentTheme = "cyan";
    this.currentMode = "sphere";
    this.resolution = "1080p";
    this.duration = 30;

    // Theme colors
    this.themes = {
      cyan: { primary: 0x00f0ff, secondary: 0x0088ff },
      purple: { primary: 0xd946ef, secondary: 0x8b5cf6 },
      lime: { primary: 0xadff2f, secondary: 0x7fff00 },
      orange: { primary: 0xff6b35, secondary: 0xff8c42 },
    };

    this.apiBaseUrl =
      window.location.origin && window.location.origin !== "null"
        ? window.location.origin
        : "http://localhost:8000";

    // Visualization objects
    this.sphereGroup = null;
    this.particleSystem = null;
    this.landscapeGroup = null;
    this.ringGroup = null;
    this.markerGroup = null;
    this.audioBuffer = null;

    this.init();
    this.setupEventListeners();
  }

  init() {
    // Scene Setup
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0e27);

    // Camera Setup
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
    this.camera.position.z = 5;

    // Renderer Setup
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.outputEncoding = THREE.sRGBEncoding;

    // Audio Context
    this.audioContext = new (
      window.AudioContext || window.webkitAudioContext
    )();
    this.analyser = this.audioContext.createAnalyser();
    this.analyser.fftSize = 256;
    this.bufferLength = this.analyser.frequencyBinCount;
    this.dataArray = new Uint8Array(this.bufferLength);

    // Create visualizations
    this.createSphere();
    this.createParticles();
    this.createLandscape();
    this.createRing();
    this.createMarkers();
    this.setMode(this.currentMode, null);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(ambientLight);

    const pointLight = new THREE.PointLight(0x00f0ff, 1);
    pointLight.position.set(10, 10, 10);
    this.scene.add(pointLight);

    // Start animation loop
    this.animate();

    // Handle window resize
    window.addEventListener("resize", () => this.onWindowResize());
  }

  createSphere() {
    if (this.sphereGroup) this.scene.remove(this.sphereGroup);

    this.sphereGroup = new THREE.Group();
    const geometry = new THREE.IcosahedronGeometry(2, 6);
    const material = new THREE.MeshPhongMaterial({
      color: this.themes[this.currentTheme].primary,
      emissive: this.themes[this.currentTheme].primary,
      wireframe: true,
      wireframeLinewidth: 2,
    });

    const mesh = new THREE.Mesh(geometry, material);
    this.sphereGroup.add(mesh);

    // Add inner sphere
    const innerGeometry = new THREE.IcosahedronGeometry(1.8, 5);
    const innerMaterial = new THREE.MeshPhongMaterial({
      color: this.themes[this.currentTheme].secondary,
      emissive: this.themes[this.currentTheme].secondary,
      wireframe: false,
      transparent: true,
      opacity: 0.3,
    });
    const innerMesh = new THREE.Mesh(innerGeometry, innerMaterial);
    this.sphereGroup.add(innerMesh);

    this.scene.add(this.sphereGroup);
  }

  createParticles() {
    if (this.particleSystem) this.scene.remove(this.particleSystem);

    const particleCount = 1000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount * 3; i += 3) {
      positions[i] = (Math.random() - 0.5) * 20;
      positions[i + 1] = (Math.random() - 0.5) * 20;
      positions[i + 2] = (Math.random() - 0.5) * 20;
    }

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      color: this.themes[this.currentTheme].primary,
      size: 0.1,
      sizeAttenuation: true,
    });

    this.particleSystem = new THREE.Points(geometry, material);
    this.scene.add(this.particleSystem);
  }

  createLandscape() {
    if (this.landscapeGroup) this.scene.remove(this.landscapeGroup);

    this.landscapeGroup = new THREE.Group();
    const segmentCount = 32;
    const geometry = new THREE.PlaneGeometry(
      20,
      20,
      segmentCount,
      segmentCount,
    );

    const material = new THREE.MeshPhongMaterial({
      color: this.themes[this.currentTheme].primary,
      emissive: this.themes[this.currentTheme].secondary,
      wireframe: false,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 3;
    this.landscapeGroup.add(mesh);

    this.scene.add(this.landscapeGroup);
  }

  createRing() {
    if (this.ringGroup) this.scene.remove(this.ringGroup);

    this.ringGroup = new THREE.Group();

    const ringGeometry = new THREE.TorusGeometry(2.7, 0.03, 16, 140);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: this.themes[this.currentTheme].primary,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    const ringMesh = new THREE.Mesh(ringGeometry, ringMaterial);
    ringMesh.rotation.x = Math.PI / 2;
    this.ringGroup.add(ringMesh);

    const outlinePoints = [];
    const steps = 80;
    for (let i = 0; i <= steps; i++) {
      const angle = (i / steps) * Math.PI * 2;
      outlinePoints.push(
        new THREE.Vector3(Math.cos(angle) * 2.75, Math.sin(angle) * 2.75, 0),
      );
    }

    const outlineGeometry = new THREE.BufferGeometry().setFromPoints(
      outlinePoints,
    );
    const outlineMaterial = new THREE.LineBasicMaterial({
      color: this.themes[this.currentTheme].secondary,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
    });
    const outlineRing = new THREE.LineLoop(outlineGeometry, outlineMaterial);
    outlineRing.rotation.x = Math.PI / 2;
    this.ringGroup.add(outlineRing);

    this.scene.add(this.ringGroup);
  }

  createMarkers() {
    if (this.markerGroup) this.scene.remove(this.markerGroup);

    this.markerGroup = new THREE.Group();
    const markerCount = 32;
    const radius = 3.05;

    for (let i = 0; i < markerCount; i++) {
      const angle = (i / markerCount) * Math.PI * 2;
      const barGeometry = new THREE.BoxGeometry(0.08, 1, 0.08);
      barGeometry.translate(0, 0.5, 0);

      const barMaterial = new THREE.MeshBasicMaterial({
        color: this.themes[this.currentTheme].secondary,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
      });

      const bar = new THREE.Mesh(barGeometry, barMaterial);
      bar.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
      bar.rotation.z = angle + Math.PI / 2;
      bar.userData = { angle, radius, baseScale: 0.5 };
      this.markerGroup.add(bar);
    }

    this.scene.add(this.markerGroup);
  }

  setupEventListeners() {
    // Audio upload
    document
      .getElementById("audioInput")
      .addEventListener("change", (e) => this.handleAudioUpload(e));

    // Playback buttons
    document
      .getElementById("playBtn")
      .addEventListener("click", () => this.play());
    document
      .getElementById("stopBtn")
      .addEventListener("click", () => this.stop());

    // Export button
    document
      .getElementById("exportBtn")
      .addEventListener("click", () => this.exportVideo());

    // Theme buttons
    document.querySelectorAll(".theme-btn").forEach((btn) => {
      btn.addEventListener("click", () =>
        this.setTheme(btn.dataset.theme, btn),
      );
    });

    // Mode buttons
    document.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => this.setMode(btn.dataset.mode, btn));
    });

    // Resolution select
    document
      .getElementById("resolutionSelect")
      .addEventListener("change", (e) => {
        this.resolution = e.target.value;
      });

    // Duration input
    document.getElementById("durationInput").addEventListener("change", (e) => {
      this.duration = parseInt(e.target.value);
    });

    // Close fullscreen
    document
      .getElementById("closeFullscreen")
      .addEventListener("click", () => this.closeFullscreen());
  }

  handleAudioUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    document.getElementById("fileName").textContent = file.name;

    const reader = new FileReader();
    reader.onload = (e) => {
      this.audioContext.decodeAudioData(e.target.result, (buffer) => {
        this.audioBuffer = buffer;

        document.getElementById("playBtn").disabled = false;
        document.getElementById("exportBtn").disabled = false;
        this.updateStatus(
          `Audio loaded: ${file.name} (${Math.round(buffer.duration)}s)`,
        );
      });
    };

    reader.readAsArrayBuffer(file);

    // Store file for export
    this.audioFile = file;
  }

  play() {
    if (!this.audioBuffer) return;

    if (this.audioContext.state === "suspended") {
      this.audioContext.resume();
    }

    if (this.audioSource) {
      try {
        this.audioSource.stop();
      } catch (e) {
        // ignore
      }
      this.audioSource.disconnect();
    }

    this.audioSource = this.audioContext.createBufferSource();
    this.audioSource.buffer = this.audioBuffer;
    this.audioSource.connect(this.analyser);
    this.analyser.connect(this.audioContext.destination);
    this.audioSource.start(0);
    this.audioSource.onended = () => {
      this.isPlaying = false;
      document.getElementById("playBtn").disabled = false;
      document.getElementById("stopBtn").disabled = true;
      this.updateStatus("Playback finished");
    };

    this.isPlaying = true;
    document.getElementById("playBtn").disabled = true;
    document.getElementById("stopBtn").disabled = false;
    this.updateStatus("🎵 Music is playing... Watch the magic happen!");
  }

  stop() {
    if (!this.audioSource) return;

    try {
      this.audioSource.stop();
    } catch (e) {
      console.log("Audio already stopped");
    }

    this.isPlaying = false;
    document.getElementById("playBtn").disabled = false;
    document.getElementById("stopBtn").disabled = true;
    this.updateStatus("Playback stopped");
  }

  setTheme(theme, button) {
    this.currentTheme = theme;
    document.querySelectorAll(".theme-btn").forEach((btn) => {
      btn.classList.remove("active");
    });
    if (button) button.classList.add("active");

    this.updateVisualization();
  }

  setMode(mode, button) {
    this.currentMode = mode;
    document.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.classList.remove("active");
    });
    if (button) button.classList.add("active");

    // Show/hide visualization groups
    this.sphereGroup.visible = mode === "sphere";
    this.particleSystem.visible = mode === "particles";
    this.landscapeGroup.visible = mode === "landscape";
    this.ringGroup.visible = mode === "sphere";
    this.markerGroup.visible = mode === "sphere";
  }

  updateVisualization() {
    this.createSphere();
    this.createRing();
    this.createMarkers();
    this.particleSystem.material.color.setHex(
      this.themes[this.currentTheme].primary,
    );

    if (this.landscapeGroup.children[0]) {
      this.landscapeGroup.children[0].material.color.setHex(
        this.themes[this.currentTheme].primary,
      );
      this.landscapeGroup.children[0].material.emissive.setHex(
        this.themes[this.currentTheme].secondary,
      );
    }
  }

  async exportVideo() {
    if (!this.audioFile) {
      this.updateStatus("⚠️ Please upload an audio file first");
      return;
    }

    // Show progress
    document.getElementById("progressContainer").style.display = "block";
    document.getElementById("exportBtn").disabled = true;

    const formData = new FormData();
    formData.append("audio", this.audioFile);
    formData.append("theme", this.currentTheme);
    formData.append("mode", this.currentMode);
    formData.append("resolution", this.resolution);
    formData.append("duration", this.duration.toString());

    try {
      this.updateStatus("📤 Uploading audio file...");

      const response = await fetch(`${this.apiBaseUrl}/export-video`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.success) {
        // Start polling for progress
        this.pollExportProgress(data.export_id);
      } else {
        throw new Error(data.message || "Export failed");
      }
    } catch (error) {
      console.error("Export error:", error);
      const message =
        error.message === "Failed to fetch"
          ? "فشل الاتصال بالخادم. تأكد من تشغيل backend على http://localhost:8000"
          : `❌ Export failed: ${error.message}`;
      this.updateStatus(message);
      document.getElementById("progressContainer").style.display = "none";
      document.getElementById("exportBtn").disabled = false;
    }
  }

  async pollExportProgress(exportId) {
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(
          `${this.apiBaseUrl}/export-progress/${exportId}`,
        );
        const data = await response.json();

        const progress = data.progress || 0;
        document.getElementById("progressFill").style.width = progress + "%";
        document.getElementById("progressText").textContent =
          Math.round(progress) + "%";

        if (data.status === "completed") {
          clearInterval(pollInterval);
          document.getElementById("progressContainer").style.display = "none";

          // Trigger download
          this.downloadVideo(data.video_url);
          this.updateStatus("✅ Video ready! Download started...");
          document.getElementById("exportBtn").disabled = false;
        } else if (data.status === "failed") {
          clearInterval(pollInterval);
          document.getElementById("progressContainer").style.display = "none";
          this.updateStatus(`❌ Export failed: ${data.error}`);
          document.getElementById("exportBtn").disabled = false;
        }
      } catch (error) {
        console.error("Progress poll error:", error);
      }
    }, 500);
  }

  downloadVideo(videoUrl) {
    const link = document.createElement("a");
    link.href = videoUrl;
    link.download = `neon-beats-${Date.now()}.mp4`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  updateStatus(message) {
    document.getElementById("statusDisplay").textContent = message;
  }

  animate = () => {
    this.animationId = requestAnimationFrame(this.animate);

    // Update audio analysis
    if (this.analyser) {
      this.analyser.getByteFrequencyData(this.dataArray);
    }

    // Update visualizations based on audio data
    const average =
      this.dataArray.reduce((a, b) => a + b) / this.dataArray.length;
    const scale = 1 + (average / 255) * 0.3;

    if (this.ringGroup && this.ringGroup.visible) {
      this.ringGroup.rotation.z += 0.0015;
    }

    if (this.markerGroup && this.markerGroup.visible) {
      const markerCount = this.markerGroup.children.length;
      this.markerGroup.children.forEach((bar, index) => {
        const dataIndex = Math.floor((index / markerCount) * this.bufferLength);
        const strength = this.dataArray[dataIndex] / 255;
        bar.scale.y = 0.6 + strength * 2.2;
        bar.material.opacity = 0.5 + strength * 0.5;
        bar.position.set(
          Math.cos(bar.userData.angle) *
            (bar.userData.radius + strength * 0.12),
          Math.sin(bar.userData.angle) *
            (bar.userData.radius + strength * 0.12),
          0,
        );
      });
    }

    if (this.sphereGroup && this.sphereGroup.visible) {
      this.sphereGroup.scale.set(scale, scale, scale);
      this.sphereGroup.rotation.x += 0.002;
      this.sphereGroup.rotation.y += 0.003;
    }

    if (this.particleSystem && this.particleSystem.visible) {
      this.particleSystem.rotation.x += 0.0003;
      this.particleSystem.rotation.y += 0.0005;

      const positions = this.particleSystem.geometry.attributes.position.array;
      for (let i = 0; i < positions.length; i += 3) {
        const dataIndex = Math.floor(
          (i / positions.length) * this.bufferLength,
        );
        const frequency = (this.dataArray[dataIndex] / 255) * 10;

        if (i % 6 === 0) {
          positions[i] +=
            Math.sin((average / 255) * Math.PI * 2) * frequency * 0.1;
        }
      }
      this.particleSystem.geometry.attributes.position.needsUpdate = true;
    }

    if (this.landscapeGroup && this.landscapeGroup.visible) {
      this.landscapeGroup.rotation.y += 0.001;

      const mesh = this.landscapeGroup.children[0];
      if (mesh && mesh.geometry.attributes.position) {
        const positions = mesh.geometry.attributes.position.array;
        const original = mesh.geometry.attributes.position.array.slice
          ? mesh.geometry.attributes.position.array.slice()
          : new Float32Array(positions);

        for (let i = 2; i < positions.length; i += 3) {
          const dataIndex = Math.floor(
            (i / positions.length) * this.bufferLength,
          );
          positions[i] = (this.dataArray[dataIndex] / 255) * 2;
        }
        mesh.geometry.attributes.position.needsUpdate = true;
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  onWindowResize() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  closeFullscreen() {
    document.getElementById("fullscreenContainer").style.display = "none";
  }
}

// Initialize visualizer when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  new NeonBeatsVisualizer();
});
