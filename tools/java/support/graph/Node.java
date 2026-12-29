package support.graph;
import java.util.*;
public class Node { public int val; public List<Node> neighbors = new ArrayList<>(); public Node() {} public Node(int v) { val = v; } public Node(int v, ArrayList<Node> n) { val = v; neighbors = n; } }
