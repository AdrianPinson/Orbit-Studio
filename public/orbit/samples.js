const samplesByRepo=[
 [
  {
   "path": "src/main/java/com/example/banker/BranchReads.java",
   "anchor": "Isolation.SERIALIZABLE",
   "sha": "demo",
   "line": 12,
   "start": 8,
   "code": [
    "",
    "/** The revision and every row returned by one request share one database snapshot. */",
    "@RestController",
    "@RequestMapping(\"/api\")",
    "@Transactional(readOnly = true, isolation = Isolation.SERIALIZABLE, timeout = 8)",
    "public class BranchReads {",
    "    private final BankRepository repo;",
    "    public BranchReads(BankRepository repo) { this.repo = repo; }",
    "",
    "    public record Snapshot(long revision, boolean open, List<Account> accounts, List<Ticket> queue) {}"
   ]
  },
  {
   "path": "src/main/java/com/example/banker/BankService.java",
   "anchor": "repo.lockWorkflow()",
   "sha": "demo",
   "line": 153,
   "start": 149,
   "code": [
    "        String fingerprint = fingerprint(operation, actor.equals(\"local-demo\") ? payload : List.of(actor, payload));",
    "        try {",
    "            return transactions.execute(status -> {",
    "                long start = System.nanoTime();",
    "                repo.lockWorkflow();",
    "                metrics.lockAcquired(System.nanoTime() - start);",
    "                var saved = repo.receipt(key.toString());",
    "                if (saved.isPresent()) {",
    "                    if (!saved.get().fingerprint().equals(fingerprint)) throw new BankException(409, \"KEY_REUSED\", \"Use a new idempotency key for a different command.\");",
    "                    metrics.replayed();"
   ]
  },
  {
   "path": "src/test/java/com/example/banker/BranchReadsTest.java",
   "anchor": "concurrentSnapshotsNeverMix",
   "sha": "demo",
   "line": 54,
   "start": 50,
   "code": [
    "        assertThatThrownBy(() -> reads.ledger(snapshot.revision(),null,1,null,\"\"))",
    "                .isInstanceOfSatisfying(BankException.class,e -> assertThat(e.status()).isEqualTo(409));",
    "    }",
    "",
    "    @Test void concurrentSnapshotsNeverMixRevisionAndBalance() throws Exception {",
    "        long revision = reads.snapshot().revision();",
    "        var writer = CompletableFuture.runAsync(() -> {",
    "            for (int i=0; i<20; i++) deposit(UUID.randomUUID());",
    "        });",
    "        try {"
   ]
  },
  {
   "path": "README.md",
   "sha": "demo",
   "anchor": "## Build and run locally",
   "line": 17,
   "start": 17,
   "code": [
    "## Build and run locally",
    "",
    "Requires **Java 17+, Maven 3.9+, and Node.js 24 LTS** to build the complete application. Python 3 is optional for the API demo script. Once built, the JAR requires only Java; Node is not needed to run it.",
    "",
    "```sh",
    "mvn -Pweb clean verify",
    "java -jar target/banker-1.0.0.jar",
    "```",
    "",
    "Open **http://127.0.0.1:8080/** for the dashboard; the API is at `/api`. The Maven `web` profile runs `npm ci`, type-checks/builds the frontend, and bundles the static assets into the same JAR. H2 writes to `./data/banker` relative to your working directory; use the same directory when restarting. The default file-backed H2 URL uses `WRITE_DELAY=0`; the release test verifies acknowledged changes after forced process termination. Preserve that setting if using a custom H2 URL. Flyway applies versioned migrations automatically. There is no separate database installation for this default mode."
   ]
  }
 ],
 [
  {
   "path": "src/main/java/io/github/example/worldtemps/service/DashboardQuery.java",
   "anchor": "filter.location() == null",
   "sha": "demo",
   "line": 62,
   "start": 58,
   "code": [
    "    /** Geography and inclusive date bounds apply to all selected cities. */",
    "    public Result apply(Filter filter, List<Location> comparisons) {",
    "        Objects.requireNonNull(filter);",
    "        Objects.requireNonNull(comparisons);",
    "        if (filter.location() == null && !comparisons.isEmpty()) {",
    "            throw new IllegalArgumentException(\"Select a primary city before adding comparisons.\");",
    "        }",
    "        List<Location> locations = java.util.stream.Stream.concat(",
    "                java.util.stream.Stream.ofNullable(filter.location()), comparisons.stream()).distinct().toList();",
    "        if (locations.size() > 3 || locations.contains(null)) {"
   ]
  },
  {
   "path": "src/main/java/io/github/example/worldtemps/service/TemperatureAnalysis.java",
   "anchor": "Collectors.groupingBy",
   "sha": "demo",
   "line": 22,
   "start": 18,
   "code": [
    "    private TemperatureAnalysis() { }",
    "",
    "    public static List<Series> analyze(List<Reading> readings, Resolution resolution) {",
    "        Objects.requireNonNull(resolution);",
    "        Map<Location, List<Reading>> locations = readings.stream().collect(Collectors.groupingBy(Location::of,",
    "                () -> new TreeMap<>(Comparator.comparing(Location::city, String.CASE_INSENSITIVE_ORDER).thenComparing(DashboardQuery.LOCATION_ORDER)), Collectors.toList()));",
    "        List<Series> series = new ArrayList<>();",
    "        locations.forEach((location, values) -> {",
    "            List<Point> points;",
    "            if (resolution == Resolution.RAW) {"
   ]
  },
  {
   "path": "src/test/java/io/github/example/worldtemps/service/LocationIdentityTest.java",
   "anchor": "gapsAndExtraObservations",
   "sha": "demo",
   "line": 31,
   "start": 27,
   "code": [
    "        assertEquals(1, DataQuality.inspect(rows).aliasGroups());",
    "        assertEquals(new Location(\"US\",\"\",\"I\").hashCode(), new Location(\"us\",\"\",\"ı\").hashCode());",
    "    }",
    "",
    "    @Test void gapsAndExtraObservationsAreIndependent() {",
    "        var d = LocalDate.of(2024,2,28);",
    "        var r = new Reading(\"America\",\"US\",\"TX\",\"A\",d,1);",
    "        var report = DataQuality.inspect(List.of(r,r,new Reading(\"America\",\"US\",\"TX\",\"A\",d.plusDays(2),3)));",
    "        assertEquals(1, report.duplicateRows());",
    "        assertEquals(1, report.missingDays());"
   ]
  },
  {
   "path": "README.md",
   "sha": "demo",
   "anchor": "## Build and run from source",
   "line": 29,
   "start": 29,
   "code": [
    "## Build and run from source",
    "",
    "Requirements: **JDK 17+**, **Maven 3.9+**, and a graphical desktop session.",
    "Maven downloads the JavaFX libraries for your operating system.",
    "",
    "```sh",
    "mvn clean verify",
    "mvn javafx:run",
    "```",
    ""
   ]
  }
 ],
 [
  {
   "path": "src/main/java/war/Simulation.java",
   "anchor": "completed.poll",
   "sha": "demo",
   "line": 49,
   "start": 45,
   "code": [
    "            // Only a bounded window is queued; large batches do not allocate all games at once.",
    "            while(next<Math.min(games,workers*2)) { int index=next++; tasks.add(completed.submit(() -> play(normalized,rules,baseSeed,index,cancelled))); }",
    "            while(count<games) {",
    "                checkCancelled(cancelled);",
    "                Future<Sample> future = completed.poll(100,TimeUnit.MILLISECONDS);",
    "                if(future==null) continue;",
    "                tasks.remove(future);",
    "                Sample sample=future.get(); samples[sample.index()]=sample; progress.accept(++count);",
    "                if(next<games) { int index=next++; tasks.add(completed.submit(() -> play(normalized,rules,baseSeed,index,cancelled))); }",
    "            }"
   ]
  },
  {
   "path": "src/main/java/war/Replay.java",
   "anchor": "Files.size(file)",
   "sha": "demo",
   "line": 53,
   "start": 49,
   "code": [
    "    public static VerifiedGame read(Path file, int roundLimit,",
    "                                   java.util.function.BiConsumer<GameState,RoundResult> observer) throws IOException {",
    "        if (roundLimit < 1 || roundLimit > 1_000_000) throw new IllegalArgumentException(\"Invalid replay round limit\");",
    "        Objects.requireNonNull(observer);",
    "        if (Files.size(file) > 96L * 1024 * 1024) throw new IOException(\"Replay exceeds the 96 MiB input limit\");",
    "        try (BufferedReader reader = Files.newBufferedReader(file, StandardCharsets.UTF_8)) {",
    "            String header = readLine(reader);",
    "            if (!VERSION.equals(header) && !V2.equals(header)) throw new IOException(\"Unknown replay version\");",
    "            Shuffle shuffle = VERSION.equals(header) ? Shuffle.CLASSIC : Shuffle.SPLITMIX64;",
    "            long seed = Long.parseLong(value(reader, \"seed\"));"
   ]
  },
  {
   "path": "src/test/java/war/ReplaySimulationTest.java",
   "anchor": "changedSeedAndChangedRoundHash",
   "sha": "demo",
   "line": 33,
   "start": 29,
   "code": [
    "        assertEquals(result,Replay.verify(trace));",
    "        assertTrue(Reports.game(List.of(\"Zoë \\\"A\\\"\",\"東京\"),-42,rules,result).contains(\"Zo\\\\u00eb \\\\\\\"A\\\\\\\"\"));",
    "        assertEquals(\"\\\"line\\\\u000abreak\\\\\\\\end\\\"\",Reports.quote(\"line\\nbreak\\\\end\"));",
    "    }",
    "    @Test void changedSeedAndChangedRoundHashAreRejected() throws Exception {",
    "        Path trace=directory.resolve(\"trace.war\"); Replay.write(trace,names,42,rules);",
    "        String original=Files.readString(trace);",
    "        Files.writeString(trace,original.replace(\"seed 42\\n\",\"seed 43\\n\"));",
    "        assertThrows(IOException.class,()->Replay.verify(trace));",
    "        Files.writeString(trace,original.replaceFirst(\"round [0-9a-f]{64}\",\"round \"+\"0\".repeat(64)));"
   ]
  },
  {
   "path": "README.md",
   "sha": "demo",
   "anchor": "## Build and run",
   "line": 21,
   "start": 21,
   "code": [
    "## Build and run",
    "",
    "Requires **Java 17+ and Maven 3.9+** to build. The standalone **console** JAR requires only Java; its engine/CLI code has no runtime dependencies or external services. JavaFX is used only by the desktop entry point.",
    "",
    "```sh",
    "mvn clean verify",
    "java -jar target/war-simulation.jar help",
    "java -jar target/war-simulation.jar play --seed 42 --names Alex,Jordan --verbose",
    "```",
    ""
   ]
  }
 ]
]
