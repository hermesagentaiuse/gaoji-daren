#pragma once
#include <bits/stdc++.h>
using namespace std;
struct ListNode { int val; ListNode* next; ListNode(int v = 0, ListNode* n = nullptr) : val(v), next(n) {} };
struct TreeNode { int val; TreeNode *left, *right; TreeNode(int v = 0, TreeNode* l = nullptr, TreeNode* r = nullptr) : val(v), left(l), right(r) {} };
struct J {
    enum { NUL, BOOL, NUM, STR, ARR } t = NUL; bool b = false; double d = 0; string s; vector<J> a;
    J& operator[](size_t i) { return a[i]; } size_t size() const { return a.size(); } int i() const { return (int)d; }
};
inline J readJson(const string& s, size_t& i) {
    while (isspace(s[i])) i++;
    J v; char c = s[i];
    if (c == '[') { v.t = J::ARR; i++; while (isspace(s[i])) i++; if (s[i] == ']') { i++; return v; } while (true) { v.a.push_back(readJson(s, i)); while (isspace(s[i])) i++; if (s[i++] == ']') return v; } }
    if (c == '"') { v.t = J::STR; i++; while (s[i] != '"') { if (s[i] == '\\') i++; v.s += s[i++]; } i++; return v; }
    if (c == 'n') { i += 4; return v; }
    if (c == 't') { v.t = J::BOOL; v.b = true; i += 4; return v; }
    if (c == 'f') { v.t = J::BOOL; i += 5; return v; }
    v.t = J::NUM; size_t n; v.d = stod(s.substr(i, 40), &n); i += n; return v;
}
inline J parseJson(const string& s) { size_t i = 0; return readJson(s, i); }

template <class T> struct Conv { static T of(J& j); };
template <class T> T conv(J& j) { return Conv<T>::of(j); }
template <> inline int Conv<int>::of(J& j) { return j.i(); }
template <> inline double Conv<double>::of(J& j) { return j.d; }
template <> inline string Conv<string>::of(J& j) { return j.s; }
template <> inline char Conv<char>::of(J& j) { return j.s[0]; }
template <class T> struct Conv<vector<T>> { static vector<T> of(J& j) { vector<T> r; for (auto& x : j.a) r.push_back(conv<T>(x)); return r; } };
template <> inline ListNode* Conv<ListNode*>::of(J& j) { ListNode d, *k = &d; for (auto& x : j.a) k = k->next = new ListNode(x.i()); return d.next; }
template <> inline TreeNode* Conv<TreeNode*>::of(J& j) {
    if (!j.size()) return nullptr;
    TreeNode* root = new TreeNode(j[0].i()); queue<TreeNode*> q; q.push(root);
    for (size_t i = 1; i < j.size() && !q.empty();) {
        TreeNode* n = q.front(); q.pop();
        if (j[i].t != J::NUL) q.push(n->left = new TreeNode(j[i].i()));
        i++;
        if (i < j.size() && j[i].t != J::NUL) q.push(n->right = new TreeNode(j[i].i()));
        i++;
    }
    return root;
}
inline ListNode* makeCycle(J& j) {
    ListNode* h = conv<ListNode*>(j[0]); int pos = j[1].i();
    if (pos >= 0) { ListNode *t = h, *p = h; while (t->next) t = t->next; while (pos--) p = p->next; t->next = p; }
    return h;
}
inline TreeNode* findNode(TreeNode* n, int v) { if (!n || n->val == v) return n; auto l = findNode(n->left, v); return l ? l : findNode(n->right, v); }

inline string dump(int v) { return to_string(v); }
inline string dump(long long v) { return to_string(v); }
inline string dump(bool v) { return v ? "true" : "false"; }
inline string dump(double v) { ostringstream o; o << setprecision(12) << v; return o.str(); }
inline string dump(char c) { return string("\"") + c + "\""; }
inline string dump(const string& s) { string r = "\""; for (char c : s) { if (c == '"' || c == '\\') r += '\\'; r += c; } return r + "\""; }
inline string dump(ListNode* n) { string r = "["; int k = 0; for (; n; n = n->next) { if (k++) r += ","; r += to_string(n->val); if (k > 20000) abort(); } return r + "]"; }
inline string dump(TreeNode* root) {
    vector<string> out; vector<TreeNode*> q{root};
    for (size_t i = 0; i < q.size(); i++) { TreeNode* n = q[i]; if (!n) { out.push_back("null"); continue; } out.push_back(to_string(n->val)); q.push_back(n->left); q.push_back(n->right); }
    while (!out.empty() && out.back() == "null") out.pop_back();
    string r = "["; for (size_t i = 0; i < out.size(); i++) r += (i ? "," : "") + out[i]; return r + "]";
}
template <class T> string dump(const vector<T>& v) { string r = "["; for (size_t i = 0; i < v.size(); i++) { if (i) r += ","; r += dump((T)v[i]); } return r + "]"; }
#ifdef RANDOM_NODE
struct Node { int val; Node *next, *random; Node(int v) : val(v), next(nullptr), random(nullptr) {} };
template <> inline Node* Conv<Node*>::of(J& j) {
    vector<Node*> n; for (auto& x : j.a) n.push_back(new Node(x[0].i()));
    for (size_t i = 0; i < n.size(); i++) { n[i]->next = i + 1 < n.size() ? n[i + 1] : nullptr; if (j[i][1].t != J::NUL) n[i]->random = n[j[i][1].i()]; }
    return n.empty() ? nullptr : n[0];
}
inline string dump(Node* h) {
    map<Node*, int> at; int k = 0; for (Node* n = h; n; n = n->next) at[n] = k++;
    string r = "["; for (Node* n = h; n; n = n->next) { if (n != h) r += ","; if (n->random && !at.count(n->random)) abort(); r += "[" + to_string(n->val) + "," + (n->random ? to_string(at[n->random]) : "null") + "]"; } return r + "]";
}
#endif
#ifdef GRAPH_NODE
struct Node { int val; vector<Node*> neighbors; Node(int v = 0) : val(v) {} };
template <> inline Node* Conv<Node*>::of(J& j) {
    vector<Node*> n; for (size_t i = 0; i < j.size(); i++) n.push_back(new Node(i + 1));
    for (size_t i = 0; i < n.size(); i++) for (auto& x : j[i].a) n[i]->neighbors.push_back(n[x.i() - 1]);
    return n.empty() ? nullptr : n[0];
}
inline string dump(Node* h) {
    map<int, Node*> all; vector<Node*> q; if (h) q.push_back(h);
    while (!q.empty()) { Node* n = q.back(); q.pop_back(); if (all.count(n->val)) continue; all[n->val] = n; for (Node* m : n->neighbors) q.push_back(m); }
    string r = "["; bool f = true; for (auto& [v, n] : all) { if (!f) r += ","; f = false; vector<int> o; for (Node* m : n->neighbors) o.push_back(m->val); r += dump(o); } return r + "]";
}
#endif
