package support;

import java.lang.reflect.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.*;

public class Runner {
    static class Json {
        final String s; int i = 0;
        Json(String s) { this.s = s; }
        void space() { while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++; }
        Object read() {
            space();
            char c = s.charAt(i);
            if (c == '[') {
                i++; List<Object> out = new ArrayList<>(); space();
                if (s.charAt(i) == ']') { i++; return out; }
                while (true) { out.add(read()); space(); if (s.charAt(i++) == ']') return out; }
            }
            if (c == '{') {
                i++; Map<String, Object> out = new HashMap<>(); space();
                if (s.charAt(i) == '}') { i++; return out; }
                while (true) { space(); String k = (String) read(); space(); i++; out.put(k, read()); space(); if (s.charAt(i++) == '}') return out; }
            }
            if (c == '"') {
                StringBuilder b = new StringBuilder(); i++;
                while (s.charAt(i) != '"') {
                    if (s.charAt(i) == '\\') { i++; if (s.charAt(i) == 'u') { b.append((char) Integer.parseInt(s.substring(i + 1, i + 5), 16)); i += 5; continue; } }
                    b.append(s.charAt(i++));
                }
                i++; return b.toString();
            }
            int j = i;
            while (i < s.length() && ",]} \n".indexOf(s.charAt(i)) < 0) i++;
            String t = s.substring(j, i);
            return switch (t) { case "null" -> null; case "true" -> true; case "false" -> false; default -> t.matches("-?\\d+") ? (Object) Integer.parseInt(t) : (Object) Double.parseDouble(t); };
        }
    }

    static Object conv(Object v, Type t) {
        if (t instanceof ParameterizedType p) {
            List<Object> out = new ArrayList<>();
            for (Object x : (List<?>) v) out.add(conv(x, p.getActualTypeArguments()[0]));
            return out;
        }
        Class<?> c = (Class<?>) t;
        if (c == ListNode.class) { ListNode d = new ListNode(), k = d; for (Object x : (List<?>) v) k = k.next = new ListNode((Integer) x); return d.next; }
        if (c == TreeNode.class) return tree((List<?>) v);
        if (c == support.random.Node.class) {
            List<?> a = (List<?>) v; support.random.Node[] n = new support.random.Node[a.size()];
            for (int i = 0; i < n.length; i++) n[i] = new support.random.Node((Integer) ((List<?>) a.get(i)).get(0));
            for (int i = 0; i < n.length; i++) { Object r = ((List<?>) a.get(i)).get(1); n[i].random = r == null ? null : n[(Integer) r]; n[i].next = i + 1 < n.length ? n[i + 1] : null; }
            return n.length == 0 ? null : n[0];
        }
        if (c == support.graph.Node.class) {
            List<?> a = (List<?>) v; support.graph.Node[] n = new support.graph.Node[a.size()];
            for (int i = 0; i < n.length; i++) n[i] = new support.graph.Node(i + 1);
            for (int i = 0; i < n.length; i++) for (Object x : (List<?>) a.get(i)) n[i].neighbors.add(n[(Integer) x - 1]);
            return n.length == 0 ? null : n[0];
        }
        if (c.isArray()) {
            List<?> a = (List<?>) v; Object out = Array.newInstance(c.getComponentType(), a.size());
            for (int i = 0; i < a.size(); i++) Array.set(out, i, conv(a.get(i), c.getComponentType()));
            return out;
        }
        if (c == char.class) return ((String) v).charAt(0);
        if (c == double.class) return ((Number) v).doubleValue();
        return v;
    }

    static TreeNode tree(List<?> v) {
        if (v.isEmpty()) return null;
        TreeNode root = new TreeNode((Integer) v.get(0)); Deque<TreeNode> q = new ArrayDeque<>(); q.add(root);
        for (int i = 1; i < v.size() && !q.isEmpty();) {
            TreeNode n = q.poll();
            if (v.get(i) != null) q.add(n.left = new TreeNode((Integer) v.get(i)));
            i++;
            if (i < v.size() && v.get(i) != null) q.add(n.right = new TreeNode((Integer) v.get(i)));
            i++;
        }
        return root;
    }

    static TreeNode find(TreeNode n, int v) {
        if (n == null || n.val == v) return n;
        TreeNode l = find(n.left, v);
        return l != null ? l : find(n.right, v);
    }

    static String list(Collection<String> x) { return "[" + String.join(",", x) + "]"; }

    static String dump(Object v, Class<?> t) {
        List<String> out = new ArrayList<>();
        if (t == ListNode.class) { for (ListNode n = (ListNode) v; n != null; n = n.next) { out.add("" + n.val); if (out.size() > 20000) throw new RuntimeException("cycle"); } return list(out); }
        if (t == TreeNode.class) {
            List<TreeNode> q = new ArrayList<>(); q.add((TreeNode) v);
            for (int i = 0; i < q.size(); i++) { TreeNode n = q.get(i); if (n == null) { out.add("null"); continue; } out.add("" + n.val); q.add(n.left); q.add(n.right); }
            while (!out.isEmpty() && out.get(out.size() - 1).equals("null")) out.remove(out.size() - 1);
            return list(out);
        }
        if (t == support.random.Node.class) {
            List<support.random.Node> all = new ArrayList<>();
            for (support.random.Node n = (support.random.Node) v; n != null; n = n.next) all.add(n);
            for (support.random.Node n : all) { if (n.random != null && !all.contains(n.random)) throw new RuntimeException("random points outside the copy"); out.add("[" + n.val + "," + (n.random == null ? "null" : "" + all.indexOf(n.random)) + "]"); }
            return list(out);
        }
        if (t == support.graph.Node.class) {
            TreeMap<Integer, support.graph.Node> all = new TreeMap<>(); Deque<support.graph.Node> q = new ArrayDeque<>();
            if (v != null) q.add((support.graph.Node) v);
            while (!q.isEmpty()) { support.graph.Node n = q.poll(); if (all.put(n.val, n) == null) q.addAll(n.neighbors); }
            for (support.graph.Node n : all.values()) { List<String> o = new ArrayList<>(); for (support.graph.Node m : n.neighbors) o.add("" + m.val); out.add(list(o)); }
            return list(out);
        }
        if (v == null) return "null";
        if (v instanceof Collection<?> c) { for (Object x : c) out.add(dump(x, x == null ? null : x.getClass())); return list(out); }
        if (v.getClass().isArray()) { for (int i = 0; i < Array.getLength(v); i++) { Object x = Array.get(v, i); out.add(dump(x, x == null ? null : x.getClass())); } return list(out); }
        if (v instanceof String || v instanceof Character) return "\"" + v.toString().replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
        return v.toString();
    }

    static Method method(Class<?> c, String name) {
        for (Method m : c.getDeclaredMethods()) if (m.getName().equals(name) && Modifier.isPublic(m.getModifiers())) { m.setAccessible(true); return m; }
        throw new RuntimeException("missing public method " + name);
    }

    static Object make(Class<?> c, List<?> args) throws Exception {
        Constructor<?> k = c.getDeclaredConstructors()[0]; k.setAccessible(true);
        Object[] a = new Object[args.size()];
        for (int i = 0; i < a.length; i++) a[i] = conv(args.get(i), k.getGenericParameterTypes()[i]);
        return k.newInstance(a);
    }

    static Object call(Object o, Method m, List<?> args) throws Exception {
        Object[] a = new Object[args.size()];
        for (int i = 0; i < a.length; i++) a[i] = conv(args.get(i), m.getGenericParameterTypes()[i]);
        return m.invoke(o, a);
    }

    static String one(Class<?> c, Map<?, ?> spec, List<?> in) throws Exception {
        String kind = (String) spec.get("kind");
        if (kind.equals("codec")) {
            Object text = method(c, "serialize").invoke(make(c, List.of()), tree((List<?>) in.get(0)));
            return dump(method(c, "deserialize").invoke(make(c, List.of()), text), TreeNode.class);
        }
        if (kind.equals("design")) {
            List<?> first = (List<?>) in.get(0); Object o = make(c, first.subList(1, first.size()));
            List<String> out = new ArrayList<>(List.of("null"));
            for (Object s : in.subList(1, in.size())) { List<?> step = (List<?>) s; Object r = call(o, method(c, (String) step.get(0)), step.subList(1, step.size())); out.add(dump(r, r == null ? null : r.getClass())); }
            return list(out);
        }
        Method m = method(c, (String) spec.get("name")); List<?> params = (List<?>) spec.get("params");
        Object[] a = new Object[in.size()];
        for (int i = 0; i < a.length; i++) {
            String k = (String) ((List<?>) params.get(i)).get(1);
            if (k.equals("NodeOf")) a[i] = find((TreeNode) a[0], (Integer) in.get(i));
            else if (k.equals("CycleList")) {
                List<?> pair = (List<?>) in.get(i); ListNode h = (ListNode) conv(pair.get(0), ListNode.class); int pos = (Integer) pair.get(1);
                if (pos >= 0) { ListNode t = h, p = h; while (t.next != null) t = t.next; for (int j = 0; j < pos; j++) p = p.next; t.next = p; }
                a[i] = h;
            } else a[i] = conv(in.get(i), m.getGenericParameterTypes()[i]);
        }
        Object r = m.invoke(make(c, List.of()), a);
        if (m.getReturnType() == void.class) return dump(a[0], m.getParameterTypes()[0]);
        if (spec.get("ret").equals("NodeVal")) return r == null ? "null" : "" + ((TreeNode) r).val;
        if (spec.get("ret").equals("ListVal")) return r == null ? "null" : "" + ((ListNode) r).val;
        return dump(r, m.getReturnType());
    }

    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newCachedThreadPool(r -> { Thread t = new Thread(null, r, "run", 1 << 26); t.setDaemon(true); return t; });
        for (int k = 1; k < args.length; k++) {
            Map<?, ?> all = (Map<?, ?>) new Json(Files.readString(Path.of(args[0], args[k], "tests.json"), StandardCharsets.UTF_8)).read();
            Map<?, ?> spec = (Map<?, ?>) all.get("spec"); List<String> out = new ArrayList<>();
            String name = spec.get("kind").equals("fn") ? "Solution" : (String) spec.get("name");
            for (Object in : (List<?>) all.get("tests")) {
                String pkg = args[k];
                Future<String> f = pool.submit(() -> one(Class.forName(pkg + "." + name), spec, (List<?>) in));
                try { out.add("{\"got\":" + f.get(10, TimeUnit.SECONDS) + "}"); }
                catch (ExecutionException e) { Throwable t = e.getCause(); if (t instanceof InvocationTargetException && t.getCause() != null) t = t.getCause(); out.add("{\"error\":" + dump(t.toString(), String.class) + "}"); }
                catch (TimeoutException e) { out.add("{\"error\":\"timeout\"}"); break; }
            }
            System.out.println(args[k] + "\t" + list(out));
        }
        System.exit(0);
    }
}
